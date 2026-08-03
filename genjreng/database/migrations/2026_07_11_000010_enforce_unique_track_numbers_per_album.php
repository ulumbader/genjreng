<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $duplicates = DB::table('songs')
            ->select('album_id', 'track_number')
            ->whereNotNull('album_id')
            ->whereNotNull('track_number')
            ->groupBy('album_id', 'track_number')
            ->havingRaw('COUNT(*) > 1')
            ->get();

        foreach ($duplicates as $duplicate) {
            $duplicateIds = DB::table('songs')
                ->where('album_id', $duplicate->album_id)
                ->where('track_number', $duplicate->track_number)
                ->orderBy('id')
                ->pluck('id');

            $usedNumbers = DB::table('songs')
                ->where('album_id', $duplicate->album_id)
                ->whereNotNull('track_number')
                ->pluck('track_number')
                ->mapWithKeys(fn ($number) => [(int) $number => true])
                ->all();

            foreach ($duplicateIds->skip(1) as $songId) {
                $nextNumber = 1;
                while (isset($usedNumbers[$nextNumber])) {
                    $nextNumber++;
                }

                DB::table('songs')->where('id', $songId)->update([
                    'track_number' => $nextNumber,
                ]);
                $usedNumbers[$nextNumber] = true;
            }
        }

        Schema::table('songs', function (Blueprint $table) {
            $table->unique(['album_id', 'track_number'], 'songs_album_track_unique');
        });
    }

    public function down(): void
    {
        Schema::table('songs', function (Blueprint $table) {
            $table->dropUnique('songs_album_track_unique');
        });
    }
};
