package com.ads.sppapd.config;


import android.app.Activity;
import android.util.Log;
import android.widget.TextView;

import androidx.annotation.NonNull;

import com.ads.sppapd.BuildConfig;
import com.ads.sppapd.R;
import com.ads.sppapd.data.DT_response_api;
import com.google.gson.Gson;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.HashMap;
import java.util.Iterator;
import java.util.Map;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class HelperApiPatch {
    private final Activity ths;
    private final Helper helper;
    public HelperApiPatch(Activity activity, Helper helper) {
        this.ths = activity;
        this.helper = helper;
    }
    public interface SUCCESS_API {
        void result(JSONObject data) throws JSONException;
    }
    public interface ERROR_API {
        void error(JSONObject data);
    }
    private void logRequest(String url) {
        if (!BuildConfig.DEBUG) return;
        Log.d("kadal", "PATCH : " + Helper.BASE_URL + url);
    }
    private void logParams(Map<String, Object> body) {
        if (!BuildConfig.DEBUG) return;
        Log.d("kadal", "param:>" + body);
    }
    private void logResponse(Response<String> response) {
        if (!BuildConfig.DEBUG) return;
        Log.d("kadal", "code : " + response.code());
        Log.d("kadal", "body : " + response.body());
        Log.d("kadal", "errorBody : " + response.errorBody());
    }
    private void logError(JSONException e) {
        if (!BuildConfig.DEBUG) return;
        Log.d("kadal", "JSON parse error : " + e.getMessage());
    }
    private void logError(Throwable t) {
        if (!BuildConfig.DEBUG) return;
        Log.d("kadal", "Throw : " + t.getMessage());
    }
    public void patch(boolean need_loading, String URL, HashMap<String, String> param, HashMap<String, Object> paramObj, SUCCESS_API onSuccess, ERROR_API onError) {
        if (need_loading) helper.loading_show();
        logRequest(URL);
        String token = helper.getToken(URL);
        ApiService apiService = ApiClient.getClient(Helper.TENANT).create(ApiService.class);
        // Gabungkan parameter String dan Object
        Map<String, Object> body = new HashMap<>();
        if (param != null) {
            body.putAll(param);
        }
        if (paramObj != null) {
            body.putAll(paramObj);
        }
        logParams(body);
        // PATCH JSON
        Call<String> call = apiService.patchRequestJson(URL, body, token);
        call.enqueue(new Callback<>() {
            @Override
            public void onResponse(@NonNull Call<String> call, @NonNull Response<String> response) {
                if (need_loading) helper.loading_dismiss();
                logResponse(response);
                if (response.isSuccessful()) {
                    if (response.body() != null) {
                        try {
                            DT_response_api data = new Gson().fromJson(response.body(), DT_response_api.class);
                            if (onSuccess != null) {
                                JSONObject dt = new JSONObject(data.getData().toString());
                                onSuccess.result(dt);
                            }
                        } catch (JSONException e) {
                            logError(e);
                            if (onError != null) {
                                onError.error(createGenericError(ths.getString(R.string.error_parsing_data)));
                            }
                        }
                    } else {
                        if (onError != null) {
                            onError.error(createGenericError(response.message()));
                        }
                    }
                } else {
                    JSONObject error = parseErrorBody(response);
                    if (onError != null) {
                        onError.error(error);
                    }
                }
            }
            @Override
            public void onFailure(@NonNull Call<String> call, @NonNull Throwable t) {
                if (need_loading) helper.loading_dismiss();
                logError(t);
                if (onError != null) {
                    JSONObject error = createGenericError(helper.getNetworkErrorMessage(t));
                    onError.error(error);
                }
            }
        });
    }
    private JSONObject parseErrorBody(Response<String> response) {
        try {
            if (response.errorBody() != null) {
                String errorJson = response.errorBody().string();
                if (!errorJson.isEmpty()) {
                    return new JSONObject(errorJson);
                }
            }
        } catch (Exception e) {
            logError(e);
        }
        return createGenericError(response.message());
    }
    private JSONObject createGenericError(String message) {
        JSONObject error = new JSONObject();
        try {
            error.put("message", message == null ? ths.getString(R.string.error_network_server) : message);
        } catch (JSONException ignored) {}
        return error;
    }
    public void set_defailt_error(TextView txt, JSONObject error) {
        if (error == null) {
            helper.error_show(txt, ths.getString(R.string.error_network_server));
            return;
        }
        String message = null;
        // shared_with (JSONObject atau JSONArray)
        Object shared = error.opt("shared_with");
        if (shared instanceof JSONObject) {
            JSONObject sharedError = (JSONObject) shared;
            Iterator<String> keys = sharedError.keys();
            if (keys.hasNext()) {
                String key = keys.next();
                JSONArray arr = sharedError.optJSONArray(key);
                if (arr != null && arr.length() > 0) {
                    message = arr.optString(0);
                } else {
                    message = sharedError.optString(key);
                }
            }
        } else if (shared instanceof JSONArray) {
            JSONArray sharedArray = (JSONArray) shared;
            if (sharedArray.length() > 0) {
                message = sharedArray.optString(0);
            }
        }
        // cek msg
        if (message != null && !message.isEmpty()) {
            helper.error_show(txt, message);
            return;
        }
        // detail
        Object detail = error.opt("detail");
        if (detail instanceof JSONArray) {
            JSONArray arr = (JSONArray) detail;
            if (arr.length() > 0) {
                message = arr.optString(0);
            }
        } else if (detail instanceof String) {
            message = (String) detail;
        }
        if (message != null && !message.isEmpty()) {
            helper.error_show(txt, message);
            return;
        }
        // non_field_errors
        Object nonField = error.opt("non_field_errors");
        if (nonField instanceof JSONArray) {
            JSONArray arr = (JSONArray) nonField;
            if (arr.length() > 0) {
                message = arr.optString(0);
            }
        } else if (nonField instanceof String) {
            message = (String) nonField;
        }
        // cek msg
        if (message != null && !message.isEmpty()) {
            helper.error_show(txt, message);
            return;
        }
        // message
        message = error.optString("message", "");
        if (!message.isEmpty()) {
            helper.error_show(txt, message);
            return;
        }
        // show msg
        helper.error_show(txt, ths.getString(R.string.error_network_server));
    }
}

