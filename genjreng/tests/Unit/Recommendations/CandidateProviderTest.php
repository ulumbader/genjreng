<?php

namespace Tests\Unit\Recommendations;

use App\Models\Album;
use App\Models\Artist;
use App\Models\Genre;
use App\Models\Song;
use App\Services\Recommendations\CandidateProvider;
use App\Services\Recommendations\ExplorationScorer;
use App\Services\Recommendations\TasteProfile;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class CandidateProviderTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();

        if (DB::connection()->getDatabaseName() !== 'genjreng_testing') {
            throw new \RuntimeException('Candidate provider tests must only run on genjreng_testing.');
        }
    }

    public function test_candidate_pool_is_bounded_valid_deduplicated_eager_loaded_and_preserves_exploration_source(): void
    {
        $now = CarbonImmutable::parse('2026-08-04T08:00:00Z');
        $genre = Genre::factory()->create();
        $artist = Artist::factory()->create();
        $album = Album::factory()->create([
            'artist_id' => $artist->id,
            'genre_id' => $genre->id,
            'release_date' => $now->subYear()->toDateString(),
        ]);
        $songIds = [];

        for ($track = 1; $track <= 30; $track++) {
            $songIds[] = Song::factory()->create([
                'album_id' => $album->id,
                'artist_id' => $artist->id,
                'genre_id' => $genre->id,
                'track_number' => $track,
                'play_count' => $track,
            ])->id;
        }

        $invalid = Song::factory()->create([
            'album_id' => null,
            'artist_id' => $artist->id,
            'genre_id' => null,
            'track_number' => 99,
            'file_path' => '',
            'play_count' => 100000,
        ]);
        $settings = config('recommendations');
        data_set($settings, 'candidates.max_pool', 20);
        data_set($settings, 'candidates.source_limit', 10);
        data_set($settings, 'candidates.exploration_scan_limit', 30);
        $scorer = new ExplorationScorer;
        $provider = new CandidateProvider($scorer, $settings);
        $candidates = $provider->provide(42, TasteProfile::empty(), '2026-08-04');
        $candidateIds = $candidates->pluck('id')->map(fn (mixed $id): int => (int) $id)->all();

        $explorationIds = $songIds;
        usort($explorationIds, function (int $left, int $right) use ($scorer): int {
            return $scorer->score(42, $right, '2026-08-04', 'hybrid-content-v1')
                <=> $scorer->score(42, $left, '2026-08-04', 'hybrid-content-v1');
        });

        $this->assertCount(20, $candidates);
        $this->assertSame($candidateIds, array_values(array_unique($candidateIds)));
        $this->assertNotContains($invalid->id, $candidateIds);
        foreach (array_slice($explorationIds, 0, 3) as $explorationId) {
            $this->assertContains($explorationId, $candidateIds);
        }
        foreach ($candidates as $candidate) {
            $this->assertTrue($candidate->relationLoaded('artist'));
            $this->assertTrue($candidate->relationLoaded('album'));
            $this->assertTrue($candidate->relationLoaded('genre'));
            $this->assertTrue($candidate->album->relationLoaded('genre'));
        }
    }

    public function test_album_genre_is_only_used_when_song_genre_is_null(): void
    {
        $now = CarbonImmutable::parse('2026-08-04T08:00:00Z');
        $albumGenre = Genre::factory()->create();
        $overrideGenre = Genre::factory()->create();
        $artist = Artist::factory()->create();
        $album = Album::factory()->create([
            'artist_id' => $artist->id,
            'genre_id' => $albumGenre->id,
            'release_date' => $now->subYear()->toDateString(),
        ]);
        $fallbackSong = Song::factory()->create([
            'album_id' => $album->id,
            'artist_id' => $artist->id,
            'genre_id' => $albumGenre->id,
            'track_number' => 1,
            'play_count' => 1,
        ]);
        $fallbackSong->update(['genre_id' => null]);
        Song::factory()->create([
            'album_id' => $album->id,
            'artist_id' => $artist->id,
            'genre_id' => $overrideGenre->id,
            'track_number' => 2,
            'play_count' => 1000,
        ]);
        $profile = TasteProfile::empty();
        $profile->genreAffinity = [$albumGenre->id => 1.0];
        $settings = config('recommendations');
        data_set($settings, 'candidates.max_pool', 1);
        data_set($settings, 'candidates.source_limit', 1);
        data_set($settings, 'candidates.exploration_scan_limit', 2);

        $candidates = (new CandidateProvider(new ExplorationScorer, $settings))
            ->provide(1, $profile, '2026-08-04');

        $this->assertCount(1, $candidates);
        $this->assertSame($fallbackSong->id, $candidates->first()->id);
    }
}
