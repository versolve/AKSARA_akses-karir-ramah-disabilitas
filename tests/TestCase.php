<?php

namespace Tests;

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Laravel\Fortify\Features;
use RuntimeException;

abstract class TestCase extends BaseTestCase
{
    public function createApplication(): Application
    {
        // Let PHPUnit's environment override values inherited from Artisan or the shell.
        unset($_SERVER['APP_CONFIG_CACHE'], $_SERVER['DB_CONNECTION'], $_SERVER['DB_DATABASE'], $_SERVER['DB_URL']);

        $app = parent::createApplication();
        $config = $app->make('config');

        if ($app->configurationIsCached()
            || $config->get('database.default') !== 'sqlite'
            || $config->get('database.connections.sqlite.database') !== ':memory:'
            || filled($config->get('database.connections.sqlite.url'))) {
            throw new RuntimeException('Tests require uncached configuration and an in-memory SQLite database.');
        }

        return $app;
    }

    protected function skipUnlessFortifyHas(string $feature, ?string $message = null): void
    {
        if (! Features::enabled($feature)) {
            $this->markTestSkipped($message ?? "Fortify feature [{$feature}] is not enabled.");
        }
    }
}
