<?php

namespace App\Support;

use Illuminate\Http\JsonResponse;

class ApiResponse
{
    public static function success(
        string $message,
        mixed $data = null,
        ?array $meta = null,
        int $status = 200
    ): JsonResponse {
        $response = [
            'success' => true,
            'message' => $message,
        ];

        if ($data !== null) {
            $response['data'] = $data;
        }

        if ($meta !== null) {
            $response['data']['meta'] = $meta;
        }

        return response()->json($response, $status);
    }

    public static function error(
        string $message,
        ?array $errors = null,
        int $status = 400,
        array $headers = []
    ): JsonResponse {
        $response = [
            'success' => false,
            'message' => $message,
        ];

        if ($errors !== null && $errors !== []) {
            $response['errors'] = $errors;
        }

        return response()->json($response, $status, $headers);
    }
}
