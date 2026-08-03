<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        // 1 admin fixed
        User::factory()->create([
            'name' => 'Admin Genjreng',
            'email' => 'admin@genjreng.test',
            'password' => Hash::make('password'),
            'role' => 'admin',
        ]);

        // 5 user dummy
        User::factory(5)->create();
    }
}
