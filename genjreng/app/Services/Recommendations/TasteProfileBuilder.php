<?php

namespace App\Services\Recommendations;

use App\Models\Like;
use App\Models\PlayHistory;
use App\Models\Song;
use App\Models\User;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class TasteProfileBuilder
{
    /** @var array<string, mixed> */
    private array $settings;

    /** @param  array<string, mixed>|null  $settings */
    public function __construct(?array $settings = null)
    {
        $this->settings = $settings ?? (array) config('recommendations');
    }

    public function build(User $user, CarbonImmutable $now): TasteProfile
    {
        $likes = Like::query()
            ->where('user_id', $user->getKey())
            ->get(['song_id', 'created_at']);

        $playlistSignals = DB::table('playlist_song')
            ->join('playlists', 'playlists.id', '=', 'playlist_song.playlist_id')
            ->where('playlists.user_id', $user->getKey())
            ->get(['playlist_song.song_id', 'playlist_song.created_at']);

        $maxHistorySongs = max(1, (int) $this->setting('history.max_profile_songs'));
        $recentPlaySongIds = PlayHistory::query()
            ->where('user_id', $user->getKey())
            ->select('song_id')
            ->groupBy('song_id')
            ->orderByRaw('MAX(played_at) DESC, song_id DESC')
            ->limit($maxHistorySongs)
            ->pluck('song_id');
        $plays = collect();

        if ($recentPlaySongIds->isNotEmpty()) {
            $halfLifeSeconds = max(0.001, (float) $this->setting('decay.half_life_days')) * 86400;
            $repeatCap = max(0.0, (float) $this->setting('signals.play_repeat_cap'));
            $plays = PlayHistory::query()
                ->where('user_id', $user->getKey())
                ->whereIn('song_id', $recentPlaySongIds)
                ->select('song_id')
                ->selectRaw('MAX(played_at) as last_played_at')
                ->selectRaw(
                    'LEAST(?, SUM(POWER(2, -GREATEST(TIMESTAMPDIFF(SECOND, played_at, ?), 0) / ?))) as decayed_units',
                    [
                        $repeatCap,
                        $now->setTimezone('UTC')->format('Y-m-d H:i:s'),
                        $halfLifeSeconds,
                    ],
                )
                ->groupBy('song_id')
                ->get();
        }

        $signals = collect();

        foreach ($likes as $like) {
            $signals->push([
                'type' => 'like',
                'song_id' => (int) $like->song_id,
                'occurred_at' => $like->created_at,
            ]);
        }

        foreach ($playlistSignals as $signal) {
            $signals->push([
                'type' => 'playlist',
                'song_id' => (int) $signal->song_id,
                'occurred_at' => $signal->created_at,
            ]);
        }

        foreach ($plays as $play) {
            $signals->push([
                'type' => 'play',
                'song_id' => (int) $play->song_id,
                'occurred_at' => $play->last_played_at,
                'weight' => (float) $this->setting('signals.play') * (float) $play->decayed_units,
            ]);
        }

        $songIds = $signals->pluck('song_id')->unique()->values();
        $songs = Song::query()
            ->with(['artist', 'album.genre', 'genre'])
            ->whereIn('id', $songIds)
            ->get()
            ->keyBy('id');

        return $this->buildFromSignals($signals, $songs, $now);
    }

    /**
     * Pure profile construction entry point used by deterministic unit tests.
     *
     * @param  Collection<int, array<string, mixed>>  $signals
     * @param  Collection<int, Song>  $songs  keyed by song id
     */
    public function buildFromSignals(Collection $signals, Collection $songs, CarbonImmutable $now): TasteProfile
    {
        $genreScores = [];
        $artistScores = [];
        $albumScores = [];
        $genreNames = [];
        $artistNames = [];
        $albumTitles = [];
        $validSongIds = [];
        $likedSongIds = [];
        $playlistSongIds = [];
        $recentlyPlayedAt = [];
        $playWeights = [];

        foreach ($signals as $signal) {
            $songId = (int) $signal['song_id'];
            /** @var Song|null $song */
            $song = $songs->get($songId);

            if (! $song) {
                continue;
            }

            $type = (string) $signal['type'];
            if (! in_array($type, ['like', 'playlist', 'play'], true)) {
                continue;
            }

            $occurredAt = $this->asImmutable($signal['occurred_at']);
            $validSongIds[$songId] = $songId;

            if ($type === 'like') {
                $likedSongIds[$songId] = $songId;
            } elseif ($type === 'playlist') {
                $playlistSongIds[$songId] = $songId;
            } elseif ($type === 'play') {
                $current = $recentlyPlayedAt[$songId] ?? null;
                if (! $current || $occurredAt->greaterThan($current)) {
                    $recentlyPlayedAt[$songId] = $occurredAt;
                }

                $playWeights[$songId][] = array_key_exists('weight', $signal)
                    ? max(0.0, (float) $signal['weight'])
                    : $this->signalWeight('play', $occurredAt, $now);

                continue;
            }

            $this->addDimensionScores(
                $song,
                $this->signalWeight($type, $occurredAt, $now),
                $genreScores,
                $artistScores,
                $albumScores,
                $genreNames,
                $artistNames,
                $albumTitles,
            );
        }

        $playCap = (float) $this->setting('signals.play') * (float) $this->setting('signals.play_repeat_cap');
        foreach ($playWeights as $songId => $weights) {
            /** @var Song|null $song */
            $song = $songs->get((int) $songId);
            if (! $song) {
                continue;
            }

            $this->addDimensionScores(
                $song,
                min($playCap, array_sum($weights)),
                $genreScores,
                $artistScores,
                $albumScores,
                $genreNames,
                $artistNames,
                $albumTitles,
            );
        }

        $genreAffinity = $this->normalize($genreScores);
        $artistAffinity = $this->normalize($artistScores);
        $albumAffinity = $this->normalize($albumScores);
        $distinctCount = count($validSongIds);
        $fullProfileCount = max(1, (int) $this->setting('confidence.full_profile_song_count'));
        $topGenreId = $this->topKey($genreAffinity);
        $topArtistId = $this->topKey($artistAffinity);
        $topAlbumId = $this->topKey($albumAffinity);

        return new TasteProfile(
            $genreAffinity,
            $artistAffinity,
            $albumAffinity,
            array_values($validSongIds),
            $recentlyPlayedAt,
            $distinctCount,
            min(1.0, $distinctCount / $fullProfileCount),
            $topGenreId,
            $topGenreId ? ($genreNames[$topGenreId] ?? null) : null,
            $topArtistId,
            $topArtistId ? ($artistNames[$topArtistId] ?? null) : null,
            $topAlbumId,
            $topAlbumId ? ($albumTitles[$topAlbumId] ?? null) : null,
            array_values($likedSongIds),
            array_values($playlistSongIds),
        );
    }

    /**
     * @param  array<int, float>  $genreScores
     * @param  array<int, float>  $artistScores
     * @param  array<int, float>  $albumScores
     * @param  array<int, string>  $genreNames
     * @param  array<int, string>  $artistNames
     * @param  array<int, string>  $albumTitles
     */
    private function addDimensionScores(
        Song $song,
        float $weight,
        array &$genreScores,
        array &$artistScores,
        array &$albumScores,
        array &$genreNames,
        array &$artistNames,
        array &$albumTitles,
    ): void {
        $genre = $song->genre ?: $song->album?->genre;

        if ($genre) {
            $genreId = (int) $genre->getKey();
            $genreScores[$genreId] = ($genreScores[$genreId] ?? 0.0) + $weight;
            $genreNames[$genreId] = (string) $genre->name;
        }

        if ($song->artist) {
            $artistId = (int) $song->artist->getKey();
            $artistScores[$artistId] = ($artistScores[$artistId] ?? 0.0) + $weight;
            $artistNames[$artistId] = (string) $song->artist->name;
        }

        if ($song->album) {
            $albumId = (int) $song->album->getKey();
            $albumScores[$albumId] = ($albumScores[$albumId] ?? 0.0) + $weight;
            $albumTitles[$albumId] = (string) $song->album->title;
        }
    }

    private function signalWeight(string $type, CarbonImmutable $occurredAt, CarbonImmutable $now): float
    {
        $base = (float) $this->setting("signals.{$type}");
        $halfLifeDays = max(0.001, (float) $this->setting('decay.half_life_days'));
        $ageDays = max(0.0, ($now->getTimestamp() - $occurredAt->getTimestamp()) / 86400);
        $decay = 2 ** (-$ageDays / $halfLifeDays);

        if ($type === 'like' || $type === 'playlist') {
            $decay = max((float) $this->setting('decay.explicit_floor'), $decay);
        }

        return $base * $decay;
    }

    /** @param  array<int, float>  $scores */
    private function normalize(array $scores): array
    {
        if ($scores === []) {
            return [];
        }

        $max = max($scores);
        if ($max <= 0.0) {
            return array_fill_keys(array_keys($scores), 0.0);
        }

        foreach ($scores as $id => $score) {
            $scores[$id] = $score / $max;
        }

        ksort($scores);

        return $scores;
    }

    /** @param  array<int, float>  $scores */
    private function topKey(array $scores): ?int
    {
        if ($scores === []) {
            return null;
        }

        uksort($scores, function (int|string $left, int|string $right) use ($scores): int {
            $scoreComparison = $scores[$right] <=> $scores[$left];

            return $scoreComparison !== 0 ? $scoreComparison : ((int) $left <=> (int) $right);
        });

        return (int) array_key_first($scores);
    }

    private function asImmutable(CarbonInterface|string $value): CarbonImmutable
    {
        return $value instanceof CarbonInterface
            ? CarbonImmutable::instance($value)
            : CarbonImmutable::parse($value);
    }

    private function setting(string $key): mixed
    {
        return data_get($this->settings, $key);
    }
}
