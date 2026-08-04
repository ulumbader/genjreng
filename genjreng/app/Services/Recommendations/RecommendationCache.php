<?php

namespace App\Services\Recommendations;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Throwable;

class RecommendationCache
{
    /** @var array<string, mixed> */
    private array $settings;

    /** @param  array<string, mixed>|null  $settings */
    public function __construct(?array $settings = null)
    {
        $this->settings = $settings ?? (array) config('recommendations');
    }

    /** @return array<string, mixed>|null */
    public function get(int $userId, ?string $expectedGeneration = null): ?array
    {
        try {
            $payload = Cache::get($this->key($userId));

            if (! is_array($payload)) {
                return null;
            }

            if (
                $expectedGeneration !== null
                && (! is_string($payload['_generation'] ?? null)
                    || ! hash_equals($expectedGeneration, $payload['_generation']))
            ) {
                return null;
            }

            return $payload;
        } catch (Throwable $exception) {
            Log::warning('recommendations.cache_read_failed', [
                'exception_class' => $exception::class,
            ]);

            return null;
        }
    }

    public function generation(int $userId): ?string
    {
        try {
            $generation = Cache::get($this->generationKey($userId));
            if (is_string($generation) && $generation !== '') {
                return $generation;
            }

            return Cache::lock($this->lockKey($userId), 5)->block(1, function () use ($userId): string {
                $existing = Cache::get($this->generationKey($userId));
                if (is_string($existing) && $existing !== '') {
                    return $existing;
                }

                $generation = (string) Str::uuid();
                Cache::put(
                    $this->generationKey($userId),
                    $generation,
                    $this->generationTtlSeconds(),
                );

                return $generation;
            });
        } catch (Throwable $exception) {
            Log::warning('recommendations.cache_generation_read_failed', [
                'exception_class' => $exception::class,
            ]);

            return null;
        }
    }

    /** @param  array<string, mixed>  $payload */
    public function put(int $userId, array $payload): void
    {
        try {
            Cache::put(
                $this->key($userId),
                $payload,
                max(1, (int) data_get($this->settings, 'cache_ttl_seconds')),
            );
        } catch (Throwable $exception) {
            Log::warning('recommendations.cache_write_failed', [
                'exception_class' => $exception::class,
            ]);
        }
    }

    /** @param  array<string, mixed>  $payload */
    public function putIfGenerationUnchanged(
        int $userId,
        array $payload,
        ?string $expectedGeneration,
    ): bool {
        if ($expectedGeneration === null) {
            return false;
        }

        try {
            return (bool) Cache::lock($this->lockKey($userId), 5)->block(1, function () use (
                $userId,
                $payload,
                $expectedGeneration,
            ): bool {
                $currentGeneration = Cache::get($this->generationKey($userId));
                if (
                    ! is_string($currentGeneration)
                    || ! hash_equals($expectedGeneration, $currentGeneration)
                ) {
                    return false;
                }

                $payload['_generation'] = $expectedGeneration;

                return (bool) Cache::put(
                    $this->key($userId),
                    $payload,
                    max(1, (int) data_get($this->settings, 'cache_ttl_seconds')),
                );
            });
        } catch (Throwable $exception) {
            Log::warning('recommendations.cache_guarded_write_failed', [
                'exception_class' => $exception::class,
            ]);

            return false;
        }
    }

    public function invalidate(int $userId): void
    {
        try {
            Cache::lock($this->lockKey($userId), 5)->block(1, function () use ($userId): void {
                Cache::put(
                    $this->generationKey($userId),
                    (string) Str::uuid(),
                    $this->generationTtlSeconds(),
                );
                Cache::forget($this->key($userId));
            });

            return;
        } catch (Throwable $exception) {
            Log::warning('recommendations.cache_coordinated_invalidation_failed', [
                'exception_class' => $exception::class,
            ]);
        }

        // Cache failure must never fail the user mutation. Preserve the required
        // bump-before-forget order as a best-effort fallback outside the lock.
        try {
            Cache::put(
                $this->generationKey($userId),
                (string) Str::uuid(),
                $this->generationTtlSeconds(),
            );
        } catch (Throwable $exception) {
            Log::warning('recommendations.cache_generation_bump_failed', [
                'exception_class' => $exception::class,
            ]);
        }

        $this->forget($userId);
    }

    public function forget(int $userId): void
    {
        try {
            Cache::forget($this->key($userId));
        } catch (Throwable $exception) {
            Log::warning('recommendations.cache_invalidation_failed', [
                'exception_class' => $exception::class,
            ]);
        }
    }

    public function key(int $userId): string
    {
        return sprintf(
            'recommendations:home:%s:user:%d',
            (string) data_get($this->settings, 'algorithm_version'),
            $userId,
        );
    }

    public function generationKey(int $userId): string
    {
        return $this->key($userId).':generation';
    }

    private function lockKey(int $userId): string
    {
        return $this->key($userId).':coordination';
    }

    private function generationTtlSeconds(): int
    {
        return max(
            (int) data_get($this->settings, 'cache_generation_ttl_seconds', 86400),
            max(1, (int) data_get($this->settings, 'cache_ttl_seconds')) * 2,
        );
    }
}
