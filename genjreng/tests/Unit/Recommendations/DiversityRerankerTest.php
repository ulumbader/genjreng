<?php

namespace Tests\Unit\Recommendations;

use App\Services\Recommendations\DiversityReranker;
use Tests\Support\BuildsRecommendationModels;
use Tests\TestCase;

class DiversityRerankerTest extends TestCase
{
    use BuildsRecommendationModels;

    public function test_diversity_limits_artist_genre_and_adjacent_album_when_catalog_is_sufficient(): void
    {
        $ranked = [];
        for ($id = 1; $id <= 8; $id++) {
            $artistId = (int) ceil($id / 2);
            $genreId = (($id - 1) % 3) + 1;
            $albumId = $id;
            $ranked[] = ['song' => $this->recommendationSong($id, $artistId, $genreId, $albumId), 'score' => 1 - $id / 100];
        }

        $selected = (new DiversityReranker)->rerank($ranked, 6);
        $artistCounts = collect($selected)->countBy(fn (array $item): int => (int) $item['song']->artist_id);
        $genreCounts = collect($selected)->countBy(fn (array $item): int => (int) $item['song']->genre_id);

        $this->assertCount(6, $selected);
        $this->assertLessThanOrEqual(2, $artistCounts->max());
        $this->assertLessThanOrEqual(3, $genreCounts->max());
        for ($index = 1; $index < count($selected); $index++) {
            $this->assertNotSame($selected[$index - 1]['song']->album_id, $selected[$index]['song']->album_id);
        }
    }

    public function test_relaxation_can_fill_sparse_catalog_but_never_relaxes_song_deduplication(): void
    {
        $ranked = [];
        for ($id = 1; $id <= 4; $id++) {
            $item = ['song' => $this->recommendationSong($id, 1, 1, 1), 'score' => 1 - $id / 100];
            $ranked[] = $item;
            $ranked[] = $item;
        }

        $selected = (new DiversityReranker)->rerank($ranked, 4, [4]);
        $ids = collect($selected)->pluck('song.id')->all();

        $this->assertCount(3, $selected);
        $this->assertSame($ids, array_values(array_unique($ids)));
        $this->assertNotContains(4, $ids);
    }
}
