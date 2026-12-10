package com.ads.sppapd.config;

import com.google.gson.JsonObject;

import okhttp3.MultipartBody;
import okhttp3.ResponseBody;
import retrofit2.Call;
import retrofit2.http.*;

import java.util.Map;
public interface ApiService {
    @POST("{url}")
    Call<String> postRequestJson(
            @Path(value = "url", encoded = true) String url,
            @Body Map<String, Object> jsonBody,
            @Header("Authorization") String token
    );

    @GET("{url}")
    Call<String> getRequest(
            @Path(value = "url", encoded = true) String url,
            @QueryMap Map<String, Object> params,
            @Header("Authorization") String token
    );

    @PATCH("{url}")
    Call<String> patchRequestJson(
            @Path(value = "url", encoded = true) String url,
            @Body Map<String, Object> jsonBody,
            @Header("Authorization") String token
    );

    @DELETE("{url}")
    Call<String> deleteRequest(
            @Path(value = "url", encoded = true) String url,
            @QueryMap Map<String, String> params,
            @Header("Authorization") String token
    );

    @Multipart
    @POST
    Call<JsonObject> uploadFile(
            @Url String url, // URL fleksibel
            @Part MultipartBody.Part file, // Field juga fleksibel
            @Header("Authorization") String token // Token opsional
    );

    @Streaming
    @GET
    Call<ResponseBody>  downloadFile(
            @Url String fileUrl,
            @Header("Authorization") String token
    );
}
