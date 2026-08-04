<?php

namespace Tests\Unit\Recommendations;

use App\Services\Recommendations\TasteProfileBuilder;
use Carbon\CarbonImmutable;
use Tests\Support\BuildsRecommendationModels;
use Tests\TestCase;

class TasteProfileBuilderTest extends TestCase
{
    use BuildsRecommendationModels;

    public function test_signal_weights_are_decayed_capped_and_normalized(): void
    {
        $now = CarbonImmutable::parse('2026-08-04T08:00:00Z');
        $songs = collect([
            $this->recommendationSong(1, 1, 1, 1),
            $this->recommendationSong(2, 2, 2, 2),
            $this->recommendationSong(3, 3, 3, 3),
            $this->recommendationSong(4, 4, 4, 4),
        ])->keyBy('id');
        $signals = collect([
            ['type' => 'like', 'song_id' => 1, 'occurred_at' => $now],
            ['type' => 'playlist', 'song_id' => 2, 'occurred_at' => $now],
            ['type' => 'play', 'song_id' => 3, 'occurred_at' => $now],
        ]);

        for ($play = 0; $play < 12; $play++) {
            $signals->push(['type' => 'play', 'song_id' => 4, 'occurred_at' => $now]);
        }

        $profile = (new TasteProfileBuilder)->buildFromSignals($signals, $songs, $now);

        $this->assertEqualsWithDelta(1.0, $profile->genreAffinity[1], 0.0001);
        $this->assertEqualsWithDelta(0.6, $profile->genreAffinity[2], 0.0001);
        $this->assertEqualsWithDelta(0.2, $profile->genreAffinity[3], 0.0001);
        $this->assertEqualsWithDelta(1.0, $profile->genreAffinity[4], 0.0001);
        $this->assertEqualsWithDelta(0.6, $profile->artistAffinity[2], 0.0001);
        $this->assertEqualsWithDelta(0.2, $profile->albumAffinity[3], 0.0001);
        $this->assertSame(4, $profile->distinctSignalSongCount);
        $this->assertEqualsWithDelta(0.8, $profile->confidence, 0.0001);
        $this->assertSame([1], $profile->likedSongIds);
        $this->assertSame([2], $profile->playlistSongIds);
    }

    public function test_time_decay_and_explicit_floor_keep_recent_signals_stronger_without_erasing_old_explicit_taste(): void
    {
        $now = CarbonImmutable::parse('2026-08-04T08:00:00Z');
        $songs = collect([
            $this->recommendationSong(1, 1, 1, 1),
            $this->recommendationSong(2, 2, 2, 2),
            $this->recommendationSong(3, 3, 3, 3),
            $this->recommendationSong(4, 4, 4, 4),
            $this->recommendationSong(5, 5, 5, 5),
        ])->keyBy('id');
        $profile = (new TasteProfileBuilder)->buildFromSignals(collect([
            ['type' => 'like', 'song_id' => 1, 'occurred_at' => $now],
            ['type' => 'like', 'song_id' => 2, 'occurred_at' => $now->subYear()],
            ['type' => 'play', 'song_id' => 3, 'occurred_at' => $now],
            ['type' => 'play', 'song_id' => 4, 'occurred_at' => $now->subDays(30)],
            ['type' => 'playlist', 'song_id' => 5, 'occurred_at' => $now->subYear()],
        ]), $songs, $now);

        $this->assertEqualsWithDelta(0.35, $profile->genreAffinity[2], 0.0001);
        $this->assertEqualsWithDelta(0.21, $profile->genreAffinity[5], 0.0001);
        $this->assertGreaterThan($profile->genreAffinity[4], $profile->genreAffinity[3]);
        $this->assertEqualsWithDelta(2.0, $profile->genreAffinity[3] / $profile->genreAffinity[4], 0.0001);
    }

    public function test_five_distinct_signal_songs_produce_full_confidence(): void
    {
        $now = CarbonImmutable::parse('2026-08-04T08:00:00Z');
        $songs = collect();
        $signals = collect();

        for ($id = 1; $id <= 5; $id++) {
            $song = $this->recommendationSong($id, $id, $id, $id);
            $songs->put($id, $song);
            $signals->push(['type' => 'play', 'song_id' => $id, 'occurred_at' => $now]);
        }

        $profile = (new TasteProfileBuilder)->buildFromSignals($signals, $songs, $now);

        $this->assertSame(5, $profile->distinctSignalSongCount);
        $this->assertSame(1.0, $profile->confidence);
    }

    public function test_album_genre_fallback_nullable_relations_and_confidence_are_safe(): void
    {
        $now = CarbonImmutable::parse('2026-08-04T08:00:00Z');
        $fallbackGenreSong = $this->recommendationSong(1, 1, 9, 1, directGenre: false);
        $nullableSong = $this->recommendationSong(2, 2, null, null);
        $builder = new TasteProfileBuilder;

        $empty = $builder->buildFromSignals(collect(), collect(), $now);
        $profile = $builder->buildFromSignals(collect([
            ['type' => 'like', 'song_id' => 1, 'occurred_at' => $now],
            ['type' => 'play', 'song_id' => 2, 'occurred_at' => $now],
        ]), collect([$fallbackGenreSong, $nullableSong])->keyBy('id'), $now);

        $this->assertSame(0.0, $empty->confidence);
        $this->assertArrayHasKey(9, $profile->genreAffinity);
        $this->assertArrayNotHasKey(0, $profile->genreAffinity);
        $this->assertArrayHasKey(2, $profile->artistAffinity);
        $this->assertSame(2, $profile->distinctSignalSongCount);
        $this->assertEqualsWithDelta(0.4, $profile->confidence, 0.0001);
    }
}
