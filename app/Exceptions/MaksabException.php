<?php

namespace App\Exceptions;

use RuntimeException;

class MaksabException extends RuntimeException
{
    public function __construct(public readonly string $errorKey)
    {
        parent::__construct($errorKey);
    }
}
