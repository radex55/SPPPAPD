package com.ads.sppapd.config;

import android.app.Activity;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;

import androidx.annotation.NonNull;

import com.ads.sppapd.BuildConfig;
import com.ads.sppapd.R;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.HashMap;
import java.util.Map;

import retrofit2.Call;
import retrofit2.Response;

public class HelperApiGet {
    private final Activity ths;
    private final Helper helper;
    private Call<String> currentCall;
    private int requestVersion = 0;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private Runnable debounceRunnable;
    public HelperApiGet(Activity activity, Helper helper){
        this.ths = activity;
        this.helper = helper;
    }
    public static final class RequestOption {
        private boolean loading = true;
        private boolean retry = true;
        private boolean autoDismiss = true;
        private boolean cancelPrevious = true;
        private long debounce = 0;
        public boolean isLoading() {
            return loading;
        }
        public boolean isRetry() {
            return retry;
        }
        public boolean isAutoDismiss() {
            return autoDismiss;
        }
        public boolean isCancelPrevious() {
            return cancelPrevious;
        }
        public long getDebounce() {
            return debounce;
        }
        public RequestOption loading(boolean value) {
            loading = value;
            return this;
        }
        public RequestOption retry(boolean value) {
            retry = value;
            return this;
        }
        public RequestOption autoDismiss(boolean value) {
            autoDismiss = value;
            return this;
        }
        public RequestOption cancelPrevious(boolean value) {
            cancelPrevious = value;
            return this;
        }
        public RequestOption debounce(long value) {
            debounce = Math.max(0, value);
            return this;
        }
    }
    public RequestOption normal() {
        return new RequestOption();
    }
    public RequestOption search() {
        return new RequestOption().loading(false).retry(false).cancelPrevious(true).debounce(300);
    }
    public RequestOption silent() {
        return new RequestOption().loading(false).retry(false).cancelPrevious(false).autoDismiss(false);
    }
    public interface ApiCallback<T>{
        void onSuccess(T data) throws JSONException;
        default boolean onError(Throwable throwable) {
            if(!BuildConfig.DEBUG) Log.d("kadal", "ApiCallback : " + throwable.getMessage());
            return false;
        }
    }
    public interface ResponseParser<T> {
        T parse(String responseBody) throws JSONException;
        static ResponseParser<JSONObject> asJsonObject() {
            return body -> new JSONObject(body).optJSONObject("data");
        }
        static ResponseParser<JSONArray> asJsonArray() {
            return body -> new JSONObject(body).optJSONArray("data");
        }
    }
    private ApiService getApiService() {
        return ApiClient.getClient(Helper.TENANT).create(ApiService.class);
    }
    private Call<String> createCall(String url, Map<String,Object> query){
        if (query == null) {
            query = new HashMap<>();
        }
        return getApiService().getRequest(url, query, helper.getToken(url));
    }
    private void startLoading(RequestOption option) {
        if (!option.isLoading()) {
            return;
        }
        if (helper.loading_is_show()) {
            helper.loading_show();
        }
    }
    private void stopLoading() {
        helper.loading_dismiss();
    }
    private void finishRequest(Call<String> call) {
        if (call == currentCall) {
            currentCall = null;
        }
    }
    private void cancelCurrentRequest() {
        if(currentCall==null){
            return;
        }
        if(!currentCall.isCanceled()){
            currentCall.cancel();
        }
        currentCall=null;
    }
    public void destroy(){
        cancelCurrentRequest();
        handler.removeCallbacksAndMessages(null);
    }
    private void logRequest(String url){
        if(!BuildConfig.DEBUG) return;
        Log.d("kadal", "GET : " + Helper.BASE_URL + url);
    }
    private void logResponse(Response<String> response){
        if(!BuildConfig.DEBUG) return;
        Log.d("kadal","code : "+response.code());
        Log.d("kadal","body : "+response.body());
        Log.d("kadal","error: "+response.errorBody());
    }
    private int nextRequestVersion() {
        return ++requestVersion;
    }
    private boolean isExpiredRequest(int version){
        if(version == -1){
            return false;
        }
        return version!=requestVersion;
    }
    private void cancelDebounce() {
        if (debounceRunnable != null) {
            handler.removeCallbacks(debounceRunnable);
            debounceRunnable = null;
        }
    }
    private void runDebounce(long delay, Runnable action) {
        cancelDebounce();
        debounceRunnable = action;
        handler.postDelayed(debounceRunnable, delay);
    }
    private <T> void executeOrDebounce(String url, Map<String,Object> query, RequestOption option, ResponseParser<T> parser, ApiCallback<T> callback) {
        if(option.getDebounce() <= 0){
            execute(url, query, option, parser, callback);
            return;
        }
        runDebounce(option.getDebounce(), ()-> execute(url, query, option, parser, callback));
    }
    public void getObject(String url, Map<String,Object> query, RequestOption option, ApiCallback<JSONObject> callback){
        executeOrDebounce(url, query, option, ResponseParser.asJsonObject(), callback);
    }
    public void getArray(String url, Map<String,Object> query, RequestOption option, ApiCallback<JSONArray> callback){
        executeOrDebounce(url, query, option, ResponseParser.asJsonArray(), callback);
    }
    private <T> void execute(String url, Map<String, Object> query, RequestOption option, ResponseParser<T> parser, ApiCallback<T> callback){
        if(option.isCancelPrevious()){
            cancelCurrentRequest();
        }
        final int version = option.getDebounce() > 0 ? nextRequestVersion() : -1;
        logRequest(url);
        startLoading(option);
        currentCall = createCall(url,query);
        currentCall.enqueue(new retrofit2.Callback<>() {
            @Override
            public void onResponse(@NonNull Call<String> call, @NonNull Response<String> response) {
                finishRequest(call);
                if (isExpiredRequest(version)) {
                    return;
                }
                if(option.isAutoDismiss()) stopLoading();
                logResponse(response);
                if(!response.isSuccessful() || response.body()==null){
                    Runnable retry = buildRetry(url, query, option, parser, callback);
                    handleHttpError(response, retry);
                    return;
                }
                try{
                    T data = parser.parse(response.body());
                    callback.onSuccess(data);
                }catch (JSONException e){
                    if(!option.isAutoDismiss()) stopLoading();
                    Runnable retry = buildRetry(url, query, option, parser, callback);
                    helper.alert(ths.getString(R.string.error_parsing_data), retry::run);
                }
            }

            @Override
            public void onFailure(@NonNull Call<String> call, @NonNull Throwable t) {
                finishRequest(call);
                if (isExpiredRequest(version)) {
                    return;
                }
                stopLoading();
                if(call.isCanceled()){
                    return;
                }
                if(callback.onError(t)){
                    return;
                }
                Runnable retry = buildRetry(url, query, option, parser, callback);
                String message = helper.getNetworkErrorMessage(t);
                helper.alert(message, retry::run);
            }
        });
    }
    private <T> Runnable buildRetry(String url, Map<String, Object> query, RequestOption option, ResponseParser<T> parser, ApiCallback<T> callback) {
        if (!option.isRetry()) {
            return () -> {};
        }
        return () -> execute(url, query, option, parser, callback);
    }
    private void handleHttpError(Response<String> response, Runnable retry){
        int code = response.code();
        if (code == 401 || code == 403) {
            helper.alert(ths.getString(R.string.error_session_login), helper::goto_login);
            return;
        }
        helper.showAlertFromErrorBody(response, retry);
    }
}
