package com.ads.sppapd.config;

import android.os.Build;
import com.ads.sppapd.BuildConfig;
import com.google.gson.Gson;
import com.google.gson.GsonBuilder;

import java.util.concurrent.TimeUnit;

import okhttp3.Dispatcher;
import okhttp3.Interceptor;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.logging.HttpLoggingInterceptor;
import retrofit2.Retrofit;
import retrofit2.converter.gson.GsonConverterFactory;
import retrofit2.converter.scalars.ScalarsConverterFactory;

public class ApiClient {
    private static Retrofit retrofit;
    private static Retrofit retrofit_no_logs;

    public static Retrofit getClient(String tenantToken) {
        if (retrofit == null) {
            Interceptor headerInterceptor = chain -> {
                Request originalRequest = chain.request();
                String userAgent = "AppsSPPPAPD/" + BuildConfig.VERSION_NAME + " (" + Build.MODEL + "; Android " + Build.VERSION.RELEASE + ")";
                Request request = originalRequest.newBuilder()
                        .header("User-Agent", userAgent)
                        .header("X-Tenant-Token", tenantToken)
                        .build();
                return chain.proceed(request);
            };

            // Logging Interceptor (opsional untuk debugging)
            HttpLoggingInterceptor logging = new HttpLoggingInterceptor();
            if (BuildConfig.DEBUG) {
                logging.setLevel(HttpLoggingInterceptor.Level.BODY);
            } else {
                logging.setLevel(HttpLoggingInterceptor.Level.NONE);
            }

            // ⭐ BATASI REQUEST AGAR TIDAK PARALEL
            Dispatcher dispatcher = new Dispatcher();
            dispatcher.setMaxRequests(1);
            dispatcher.setMaxRequestsPerHost(1);

            // OkHttpClient dengan semua interceptor
            OkHttpClient client = new OkHttpClient.Builder()
                    .dispatcher(dispatcher)
                    .retryOnConnectionFailure(true)
                    .connectTimeout(120, TimeUnit.SECONDS)
                    .readTimeout(120, TimeUnit.SECONDS)
                    .writeTimeout(120, TimeUnit.SECONDS)
                    .addInterceptor(headerInterceptor) // <-- Tambahkan di sini
                    .addInterceptor(logging)
                    .build();

            Gson gson = new GsonBuilder()
                        .serializeNulls() // ⭐ WAJIB agar null ikut dikirim
                        .create();

            // Retrofit
            retrofit = new Retrofit.Builder()
                    .baseUrl(Helper.BASE_URL)
                    .addConverterFactory(ScalarsConverterFactory.create())
                    .addConverterFactory(GsonConverterFactory.create(gson))
                    .client(client)
                    .build();
        }
        return retrofit;
    }

    public static Retrofit getClientNoLogs(String tenantToken) {
        if (retrofit_no_logs == null) {
            Interceptor headerInterceptor = chain -> {
                Request originalRequest = chain.request();
                String userAgent = "AppsSPPPAPD/" + BuildConfig.VERSION_NAME + " (" + Build.MODEL + "; Android " + Build.VERSION.RELEASE + ")";
                Request request = originalRequest.newBuilder()
                        .header("User-Agent", userAgent)
                        .header("X-Tenant-Token", tenantToken)
                        .build();
                return chain.proceed(request);
            };

            // ⭐ BATASI REQUEST AGAR TIDAK PARALEL
            Dispatcher dispatcher = new Dispatcher();
            dispatcher.setMaxRequests(1);
            dispatcher.setMaxRequestsPerHost(1);

            // OkHttpClient dengan semua interceptor
            OkHttpClient client = new OkHttpClient.Builder()
                    .dispatcher(dispatcher)
                    .retryOnConnectionFailure(true)
                    .connectTimeout(120, TimeUnit.SECONDS)
                    .readTimeout(120, TimeUnit.SECONDS)
                    .writeTimeout(120, TimeUnit.SECONDS)
                    .addInterceptor(headerInterceptor) // <-- Tambahkan di sini
                    .build();

            Gson gson = new GsonBuilder()
                        .serializeNulls() // ⭐ WAJIB agar null ikut dikirim
                        .create();

            // Retrofit
            retrofit_no_logs = new Retrofit.Builder()
                    .baseUrl(Helper.BASE_URL)
                    .addConverterFactory(ScalarsConverterFactory.create())
                    .addConverterFactory(GsonConverterFactory.create(gson))
                    .client(client)
                    .build();
        }
        return retrofit_no_logs;
    }

    public static void reset() {
        retrofit = null;
        retrofit_no_logs = null;
    }
}