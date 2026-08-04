<?php

namespace Tests\Unit\Recommendations;

use App\Models\Album;
use App\Models\Artist;
use App\Models\Genre;
use App\Models\PlayHistory;
use App\Models\Song;
use App\Models\User;
use App\Services\Recommendations\TasteProfileBuilder;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class TasteProfileBuilderDatabaseTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();

        if (DB::connection()->getDatabaseName() !== 'genjreng_testing') {
            throw new \RuntimeException('Taste profile database tests must only run on genjreng_testing.');
        }
    }

    public function test_history_is_aggregated_with_repeat_cap_and_bounded_to_recent_distinct_songs(): void
    {
        $now = CarbonImmutable::parse('2026-08-04T08:00:00Z');
        $user = User::factory()->create();
        $first = $this->createSong(1);
        $second = $this->createSong(2);
        $excludedOldSong = $this->createSong(3);

        for ($play = 0; $play < 10; $play++) {
            PlayHistory::create([
                'user_id' => $user->id,
                'song_id' => $first->id,
                'played_at' => $now,
            ]);
        }
        PlayHistory::create([
            'user_id' => $user->id,
            'song_id' => $second->id,
            'played_at' => $now->subHour(),
        ]);
        PlayHistory::create([
            'user_id' => $user->id,
            'song_id' => $excludedOldSong->id,
            'played_at' => $now->subDays(40),
        ]);

        config()->set('recommendations.history.max_profile_songs', 2);
        $profile = (new TasteProfileBuilder)->build($user, $now);
        $expectedSecondAffinity = (2 ** (-(1 / 24) / 30)) / 5;

        $this->assertSame(2, $profile->distinctSignalSongCount);
        $this->assertSame(1.0, $profile->genreAffinity[(int) $first->genre_id]);
        $this->assertEqualsWithDelta(
            $expectedSecondAffinity,
            $profile->genreAffinity[(int) $second->genre_id],
            0.0001,
        );
        $this->assertArrayNotHasKey((int) $excludedOldSong->genre_id, $profile->genreAffinity);
        $this->assertEqualsCanonicalizing(
            [$first->id, $second->id],
            array_keys($profile->recentlyPlayedAt),
        );
    }

    private function createSong(int $suffix): Song
    {
        $genre = Genre::factory()->create();
        $artist = Artist::factory()->create();
        $album = Album::factory()->create([
            'artist_id' => $artist->id,
            'genre_id' => $genre->id,
        ]);

        return Song::factory()->create([
            'album_id' => $album->id,
            'artist_id' => $artist->id,
            'genre_id' => $genre->id,
            'track_number' => $suffix,
        ]);
    }
}
