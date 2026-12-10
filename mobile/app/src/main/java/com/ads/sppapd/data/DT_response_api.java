package com.ads.sppapd.data;

import com.google.gson.JsonObject;


public class DT_response_api {
    boolean success;
    String message;
    JsonObject data;

    public DT_response_api(boolean success, String message, JsonObject data) {
        this.success = success;
        this.message = message;
        this.data = data;
    }

    public boolean isSuccess() {
        return success;
    }

    public void setSuccess(boolean success) {
        this.success = success;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public JsonObject getData() {
        return data;
    }

    public void setData(JsonObject data) {
        this.data = data;
    }
}
