<?php

namespace Tests\Unit\Recommendations;

use App\Services\Recommendations\SongRanker;
use Carbon\CarbonImmutable;
use Tests\Support\BuildsRecommendationModels;
use Tests\TestCase;

class SongRankerTest extends TestCase
{
    use BuildsRecommendationModels;

    public function test_confidence_blends_cold_start_and_content_affinity_without_popularity_domination(): void
    {
        $now = CarbonImmutable::parse('2026-08-04T08:00:00Z');
        $matching = $this->recommendationSong(1, 1, 1, 1, 10, $now->subDays(30));
        $popular = $this->recommendationSong(2, 2, 2, 2, 100000, $now->subDays(30));
        $candidates = collect([$matching, $popular]);
        $ranker = new SongRanker;

        $cold = $ranker->rank(
            $candidates,
            $this->recommendationProfile(0.0, [1 => 1.0], [1 => 1.0], [1 => 1.0]),
            7,
            $now,
            '2026-08-04',
        );
        $partial = $ranker->rank(
            $candidates,
            $this->recommendationProfile(0.5, [1 => 1.0], [1 => 1.0], [1 => 1.0]),
            7,
            $now,
            '2026-08-04',
        );
        $full = $ranker->rank(
            $candidates,
            $this->recommendationProfile(1.0, [1 => 1.0], [1 => 1.0], [1 => 1.0]),
            7,
            $now,
            '2026-08-04',
        );

        $this->assertSame(2, $cold[0]['song']->id);
        $this->assertSame(1, $full[0]['song']->id);
        $matchingCold = collect($cold)->first(fn (array $item): bool => $item['song']->id === 1)['score'];
        $matchingPartial = collect($partial)->first(fn (array $item): bool => $item['song']->id === 1)['score'];
        $matchingFull = collect($full)->first(fn (array $item): bool => $item['song']->id === 1)['score'];
        $this->assertGreaterThan($matchingCold, $matchingPartial);
        $this->assertGreaterThan($matchingPartial, $matchingFull);
    }

    public function test_recent_play_penalty_follows_all_configured_time_windows(): void
    {
        $now = CarbonImmutable::parse('2026-08-04T08:00:00Z');
        $song = $this->recommendationSong(1, 1, null, null, 100, $now->subDays(30));
        $ranker = new SongRanker;
        $score = function (?CarbonImmutable $lastPlayedAt) use ($ranker, $song, $now): float {
            $recent = $lastPlayedAt ? [1 => $lastPlayedAt] : [];

            return $ranker->rank(
                collect([$song]),
                $this->recommendationProfile(0.0, recentlyPlayedAt: $recent),
                1,
                $now,
                '2026-08-04',
            )[0]['score'];
        };

        $baseline = $score(null);
        $this->assertEqualsWithDelta(0.30, $baseline - $score($now->subHours(12)), 0.0001);
        $this->assertEqualsWithDelta(0.15, $baseline - $score($now->subDays(2)), 0.0001);
        $this->assertEqualsWithDelta(0.05, $baseline - $score($now->subDays(15)), 0.0001);
        $this->assertEqualsWithDelta(0.00, $baseline - $score($now->subDays(31)), 0.0001);
    }

    public function test_reason_uses_dominant_personal_factor_and_nullable_song_is_ranked_safely(): void
    {
        $now = CarbonImmutable::parse('2026-08-04T08:00:00Z');
        $genreSong = $this->recommendationSong(1, 1, 1, null, 5, $now);
        $nullableSong = $this->recommendationSong(2, 2, null, null, 4, $now);
        $ranked = (new SongRanker)->rank(
            collect([$genreSong, $nullableSong]),
            $this->recommendationProfile(1.0, [1 => 1.0], [1 => 0.1]),
            10,
            $now,
            '2026-08-04',
        );

        $genreItem = collect($ranked)->first(fn (array $item): bool => $item['song']->id === 1);
        $this->assertSame('genre_affinity', $genreItem['reason']['code']);
        $this->assertContains(
            collect($ranked)->first(fn (array $item): bool => $item['song']->id === 2)['reason']['code'],
            ['new_release', 'popular_now', 'discovery'],
        );
    }

    public function test_reason_codes_cover_explicit_like_playlist_and_album_affinity(): void
    {
        $now = CarbonImmutable::parse('2026-08-04T08:00:00Z');
        $songs = collect([
            $this->recommendationSong(1, 1, 1, 1, releaseDate: $now),
            $this->recommendationSong(2, 2, 2, 2, releaseDate: $now),
            $this->recommendationSong(3, 3, 3, 3, releaseDate: $now),
        ]);
        $profile = $this->recommendationProfile(
            1.0,
            albums: [3 => 1.0],
            likedSongIds: [1],
            playlistSongIds: [2],
        );
        $ranked = (new SongRanker)->rank($songs, $profile, 1, $now, '2026-08-04');
        $reasons = collect($ranked)->mapWithKeys(
            fn (array $item): array => [$item['song']->id => $item['reason']['code']],
        );

        $this->assertSame('liked_music', $reasons[1]);
        $this->assertSame('playlist_affinity', $reasons[2]);
        $this->assertSame('album_affinity', $reasons[3]);
    }
}
