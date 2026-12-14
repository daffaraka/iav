<?php

namespace Tests;

use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Foundation\Testing\DatabaseTruncation;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use RuntimeException;

abstract class TestCase extends BaseTestCase
{
    /**
     * Prevent destructive test traits from ever running against the primary local database.
     */
    protected function setUpTraits()
    {
        $uses = array_flip(class_uses_recursive(static::class));

        if (
            isset($uses[RefreshDatabase::class]) ||
            isset($uses[DatabaseMigrations::class]) ||
            isset($uses[DatabaseTruncation::class])
        ) {
            $connection = config('database.default');
            $database = config("database.connections.{$connection}.database");

            if ($connection === 'mysql' && $database === 'iav') {
                throw new RuntimeException(
                    'Refusing to run destructive database test trait against primary database "iav". '
                    . 'Configure an isolated testing database (e.g., iav_testing) in phpunit.xml.'
                );
            }
        }

        return parent::setUpTraits();
    }
}
