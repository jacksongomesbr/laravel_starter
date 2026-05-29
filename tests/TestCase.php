<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    public function createApplication()
    {
        $app = require __DIR__.'/../bootstrap/app.php';

        $app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

        $this->ensureTestingDatabaseIsSafe();

        return $app;
    }

    private function ensureTestingDatabaseIsSafe(): void
    {
        $connection = config('database.default');
        $database = config("database.connections.{$connection}.database");

        if ($connection === 'sqlite' && $database === ':memory:') {
            return;
        }

        if ($database === 'testing') {
            return;
        }

        throw new \RuntimeException(
            "Refusing to run tests against database [{$database}]. Use composer test or set DB_DATABASE=testing.",
        );
    }
}
