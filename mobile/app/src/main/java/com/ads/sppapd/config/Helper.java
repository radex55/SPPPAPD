package com.ads.sppapd.config;

import static android.content.Context.MODE_PRIVATE;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.Dialog;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.ColorStateList;
import android.util.Log;
import android.util.TypedValue;
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewParent;
import android.view.Window;
import android.view.WindowManager;
import android.view.inputmethod.InputMethodManager;
import android.widget.Button;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;
import androidx.core.text.HtmlCompat;

import com.ads.sppapd.BuildConfig;
import com.ads.sppapd.R;
import com.ads.sppapd.data.DT_user;
import com.ads.sppapd.file.main.Beranda;
import com.ads.sppapd.file.main.BerandaDetail;
import com.ads.sppapd.file.onboarding.Login;
import com.google.gson.Gson;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.text.SimpleDateFormat;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.Date;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class Helper {
    public static String BASE_URL = "https://be.karin-sa.my.id/";
    public static String API_VERSION = "api/";
    public static String TENANT = "kNB13s7lAZdCZh6UJC7zrp9NlOfO24MCH5zLEuZQemizoSNUERySKBk6rcD4mQ94";
    public String URL_LOGIN = API_VERSION+"login/";
    public String SET_TOKEN = "access_token";
    public String SET_USERNAME = "username";
    public String SET_PASSWORD = "password";
    public String SET_ID = "id";
    public String SET_NAME = "nama";
    public String SET_ROLE = "roles";
    public String SET_DEVICE_ID = "device_id";
    public int DEFFAULT_PAGINATION = 25;
    @SuppressLint("ConstantLocale")
    public static final String today = new SimpleDateFormat("yyyy-MM-dd", Locale.getDefault()).format(new Date());
    Activity ths;
    Dialog dialogLoading;
    SharedPreferences loged;
    SharedPreferences.Editor loged_edit;
    public Helper(Activity context) {
        this.ths = context;
        //===================================
        loged = ths.getSharedPreferences("USER", MODE_PRIVATE);
        loged_edit=loged.edit();
        //loading===========================
        dialogLoading = new Dialog(ths);
        dialogLoading.requestWindowFeature(Window.FEATURE_NO_TITLE);
        dialogLoading.setCanceledOnTouchOutside(false);
        dialogLoading.setCancelable(false);
        dialogLoading.setContentView(R.layout.dialog_loading);
        Objects.requireNonNull(dialogLoading.getWindow()).setBackgroundDrawableResource(android.R.color.transparent);
        //===================================
    }
    public Dialog new_dialog() {
        Dialog dlg = new Dialog(ths);
        dlg.requestWindowFeature(Window.FEATURE_NO_TITLE);
        dlg.setCanceledOnTouchOutside(false);
        dlg.setContentView(R.layout.popup_alert); // awal init, jgn di hapus utk dasaran fixed lebar
        Window window = dlg.getWindow();
        if (window != null) {
            window.setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);

            int marginHorizontal = 4;
            android.graphics.drawable.ColorDrawable back = new android.graphics.drawable.ColorDrawable(android.graphics.Color.TRANSPARENT);
            android.graphics.drawable.InsetDrawable inset = new android.graphics.drawable.InsetDrawable(back, marginHorizontal, 0, marginHorizontal, 0);

            window.setBackgroundDrawable(inset);
        }else{
            if (dlg.getWindow() != null) {
                dlg.getWindow().setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
                dlg.getWindow().setBackgroundDrawableResource(android.R.color.transparent);
            }
        }
        return dlg;
    }

    public String clean_html(String str) {
        if (str == null) {
            return "";
        }
        return HtmlCompat.fromHtml(str, HtmlCompat.FROM_HTML_MODE_LEGACY).toString();
    }
    public void error_show(TextView el_error, String text) {
        if (el_error == null) {
            @SuppressLint("DiscouragedApi")
            int txt_error = ths.getResources().getIdentifier("txt_error", "id", ths.getPackageName());
            if (txt_error != 0) {
                el_error = ths.findViewById(txt_error);
            }
        }
        // jika null parent
        if (el_error == null) {
            Log.d("kadal", "Elemen error belum ditambahkan.");
            return;
        }
        // apply text
        el_error.setText(clean_html("<i>" + text + "</i>"));
        el_error.setVisibility(View.VISIBLE);
        // Scroll menuju TextView error
        TextView finalEl_error = el_error;
        el_error.post(() -> {
            finalEl_error.requestFocus();
            ViewParent parent = finalEl_error.getParent();
            while (parent != null) {
                if (parent instanceof ScrollView) {
                    ScrollView scrollView = (ScrollView) parent;
                    int offset = (int) (48 * scrollView.getResources().getDisplayMetrics().density);
                    int[] location = new int[2];
                    finalEl_error.getLocationOnScreen(location);
                    int[] scrollLocation = new int[2];
                    scrollView.getLocationOnScreen(scrollLocation);
                    int targetY = location[1] - scrollLocation[1] - offset;
                    scrollView.smoothScrollTo(0, scrollView.getScrollY() + targetY);
                    break;
                }
                if (parent instanceof View) {
                    parent = ((View) parent).getParent();
                } else {
                    break;
                }
            }
        });
    }
    public void hideKeyboardManual(View view) {
        InputMethodManager imm = (InputMethodManager) ths.getSystemService(Context.INPUT_METHOD_SERVICE);
        if (imm != null) {
            imm.hideSoftInputFromWindow(view.getWindowToken(), 0);
        }
    }

    private boolean isActivityValid() {
        if (ths == null) {
            return true;
        }

        if (ths.isFinishing()) {
            return true;
        }

        return ths.isDestroyed();
    }
    public interface CB_run {
        void run();
    }
    public void alert(String pesan) {
        alert(pesan, () -> {});
    }
    public void alert(String pesan, CB_run cb_ya) {
        alert(pesan, cb_ya, null, ths.getString(R.string.txt_ok), ths.getString(R.string.txt_kembali));
    }
    public void alert(String pesan, CB_run cb_ya, CB_run cb_tidak) {
        alert(pesan, cb_ya, cb_tidak, ths.getString(R.string.txt_ya), ths.getString(R.string.txt_tidak));
    }
    public void alert(String pesan, CB_run cb_ya, CB_run cb_tidak, String txtYa, String txtTidak) {
        if (isActivityValid()) {
            return;
        }
        Dialog popup_alert = new_dialog();
        popup_alert.setCancelable(false);
        popup_alert.setContentView(R.layout.popup_alert);
        TextView isi_alert = popup_alert.findViewById(R.id.isi_alert);
        Button btn_alert_ya = popup_alert.findViewById(R.id.btn_ya);
        Button btn_alert_tidak = popup_alert.findViewById(R.id.btn_tidak);
        btn_alert_ya.setOnClickListener(new OnSingleClick() {
            @Override
            public void onSingleClick(View v) {
                popup_alert.dismiss();
                cb_ya.run();
            }
        });
        btn_alert_tidak.setOnClickListener(new OnSingleClick() {
            @Override
            public void onSingleClick(View v) {
                popup_alert.dismiss();
                cb_tidak.run();
            }
        });
        if (cb_tidak != null) {
            btn_alert_tidak.setVisibility(View.VISIBLE);
        } else {
            btn_alert_tidak.setVisibility(View.GONE);
        }
        btn_alert_ya.setText(txtYa != null ? txtYa : (cb_tidak == null ? ths.getString(R.string.txt_ok) : ths.getString(R.string.txt_kembali)));
        String xtxtTidak=(txtTidak != null ? txtTidak : (cb_ya == null ? ths.getString(R.string.txt_kembali) : ths.getString(R.string.txt_tidak)));
        btn_alert_tidak.setText(xtxtTidak);
        isi_alert.setText(clean_html(pesan));
        btn_alert_ya.setBackgroundTintList(ContextCompat.getColorStateList(ths, R.color.primary));
        btn_alert_tidak.setBackgroundResource(R.drawable.bg_editext_invalid);
        popup_alert.show();
    }

    public void loading_show() {
        loading_show(ths.getString(R.string.silahkan_tunggu));
    }
    public boolean loading_is_show() {
        return (dialogLoading == null || !dialogLoading.isShowing());
    }
    public void loading_show(String msg) {
        loading_show(msg, true);
    }
    public void loading_show(String msg, boolean need_animation) {
        if (dialogLoading == null) {
            return;
        }
        ProgressBar progress_ldg = dialogLoading.findViewById(R.id.progress_ldg);
        TextView xmode_loading = dialogLoading.findViewById(R.id.xmode);
        xmode_loading.setText(clean_html(msg));
        if (!msg.isEmpty() && !msg.equals(ths.getString(R.string.silahkan_tunggu)) && msg.length() > 50) {
            xmode_loading.setTextSize(TypedValue.COMPLEX_UNIT_PX, ths.getResources().getDimension(R.dimen.fontSizeSm));
        }
        if(need_animation){
            progress_ldg.setVisibility(View.VISIBLE);
        }else{
            progress_ldg.setVisibility(View.GONE);
        }
        if (dialogLoading.isShowing()) {
            return;
        }
        try {
            dialogLoading.show();
        } catch (WindowManager.BadTokenException | IllegalStateException e) {
            if (BuildConfig.DEBUG) {
                Log.e("kadal", "loading_show gagal", e);
            }
        }
    }
    public void loading_dismiss() {
        if (dialogLoading == null) {
            return;
        }

        if (!dialogLoading.isShowing()) {
            return;
        }

        try {
            dialogLoading.dismiss();
        } catch (IllegalArgumentException e) {
            if (BuildConfig.DEBUG) {
                Log.e("kadal", "loading_dismiss: dialog sudah tidak terdaftar", e);
            }
        }
    }

    public interface CB_api_delete {
        void onSuccess();
    }
    public void custom_post_with_delete(String URL, HashMap<String, String> param, CB_api_delete callback) {
        if (BuildConfig.DEBUG) Log.d("kadal","DELETE:>"+BASE_URL+URL);
        if (loading_is_show()) loading_show();

        String token = "";
        if (!URL.equals(URL_LOGIN)) {
            if(!loged.getString(SET_TOKEN, "").isEmpty()) token = "Token " + loged.getString(SET_TOKEN, "");
        }
        ApiService apiService = ApiClient.getClient(TENANT).create(ApiService.class);

        Call<String> call = apiService.deleteRequest(URL, param, token);
        if (BuildConfig.DEBUG) Log.d("kadal", "param:>" + param);

        call.enqueue(new Callback<>() {
            @Override
            public void onResponse(@NonNull Call<String> call, @NonNull Response<String> response) {
                loading_dismiss();
                if (BuildConfig.DEBUG){
                    Log.d("kadal", "code: " + response.code());
                    Log.d("kadal", "body: " + response.body());
                    Log.d("kadal", "errorBody: " + response.errorBody());
                }
                if (response.isSuccessful()) {
                    if (callback != null) {
                        callback.onSuccess(); // 🔥 callback dipanggil di sini
                    }else{
                        ths.finish();
                    }
                } else {
                    showAutoAlertFromErrorBody(URL, response);
                }
            }

            @Override
            public void onFailure(@NonNull Call<String> call, @NonNull Throwable t) {
                loading_dismiss();
                showJsonError(URL, param, callback);
                if (BuildConfig.DEBUG)  Log.d("kadal", "Throw:>" + t.getMessage());
            }

            @SuppressLint("UnsafeIntentLaunch")
            private void showJsonError(String URL, HashMap<String, String> param, CB_api_delete callback) {
                alert(ths.getString(R.string.error_network), () -> custom_post_with_delete(URL, param, callback));
            }
        });
    }

    private void showAutoAlertFromErrorBody(String URL, Response<String> response) {
        showAutoAlertFromErrorBody(URL, response, ()->{});
    }
    private void showAutoAlertFromErrorBody(String URL, Response<String> response, Runnable nextFunc) {
        loading_dismiss();
        try {
            if (response.errorBody() != null) {
                String errorJson = response.errorBody().string();
                JSONObject errorObj = new JSONObject(errorJson);

                // Gunakan recursive extractor
                StringBuilder messageCollector = new StringBuilder();
                extractMessages(errorObj, messageCollector);

                String finalMessage = messageCollector.toString().trim();
                if (!finalMessage.isEmpty()) {
                    if (URL.equals(URL_LOGIN)) {
                        if (ths.getClass().getSimpleName().equalsIgnoreCase("Login") || ths.getClass().getSimpleName().equalsIgnoreCase("ModeOffline")) {
                            alert(finalMessage, nextFunc::run);
                        }else{
                            alert(finalMessage, this::goto_login);
                        }
                    } else {
                        alert(finalMessage, nextFunc::run);
                    }
                } else {
                    alert(ths.getString(R.string.error_network_server), nextFunc::run);
                }
            } else {
                alert(ths.getString(R.string.error_network_server)+" : (null).", nextFunc::run);
            }
        } catch (IOException | JSONException e) {
            if (BuildConfig.DEBUG)  Log.d("kadal", "IOException | JSONException:>" + e.getMessage());
            alert(ths.getString(R.string.error_parsing_data), nextFunc::run);
        }
    }
    private void extractMessages(Object json, StringBuilder collector) throws JSONException {
        if (json instanceof JSONObject) {
            JSONObject obj = (JSONObject) json;
            Iterator<String> keys = obj.keys();
            while (keys.hasNext()) {
                String key = keys.next();
                extractMessages(obj.get(key), collector);
            }
        } else if (json instanceof JSONArray) {
            JSONArray array = (JSONArray) json;
            for (int i = 0; i < array.length(); i++) {
                extractMessages(array.get(i), collector);
            }
        } else if (json instanceof String) {
            String message = (String) json;
            if (collector.indexOf(message) == -1) { // hindari duplikat
                collector.append(message).append("\n");
            }
        }
    }

    protected String getToken(String url){
        if(url.equals(URL_LOGIN)) return "";
        String token = loged.getString(SET_TOKEN,"");
        if(token.isEmpty()) return "";
        return "Bearer " + token;
    }
    public enum ErrorMessageMode {
        MESSAGE_ONLY, KEY_AND_MESSAGE
    }
    public void showAlertFromErrorBody(Response<String> response, Runnable retry) {
        if(!BuildConfig.DEBUG){
            showAlertFromErrorBody("", response, ErrorMessageMode.MESSAGE_ONLY, retry);
        }else{
            showAlertFromErrorBody("", response, ErrorMessageMode.KEY_AND_MESSAGE, retry);
        }
    }
    public void showAlertFromErrorBody(String URL, Response<String> response, ErrorMessageMode mode, Runnable retry) {
        loading_dismiss();
        try {
            if (response.errorBody() == null) {
                alert(ths.getString(R.string.error_network_server), retry::run);
                return;
            }
            String errorJson = response.errorBody().string();
            JSONObject json = new JSONObject(errorJson);
            StringBuilder builder = new StringBuilder();
            extractErrorMessages(json, null, builder, new HashSet<>(), mode);

            String message = builder.toString().trim();
            if (message.isEmpty()) {
                message = ths.getString(R.string.error_network_server);
            }
            if (URL.equals(URL_LOGIN)) {
                if (!ths.getClass().getSimpleName().equalsIgnoreCase("Login") && !ths.getClass().getSimpleName().equalsIgnoreCase("ModeOffline")) {
                    alert(ths.getString(R.string.error_network_server), this::goto_login);
                    return;
                }
            }
            alert(message, retry::run);
        } catch (Exception e) {
            if (BuildConfig.DEBUG) {
                Log.e("kadal", "JSONException:", e);
            }
            alert(ths.getString(R.string.error_parsing_data), retry::run);
        }
    }
    private void extractErrorMessages(Object json, String parentKey, StringBuilder collector, Set<String> cache, ErrorMessageMode mode) throws JSONException {
        if (json instanceof JSONObject) {
            JSONObject obj = (JSONObject) json;
            Iterator<String> keys = obj.keys();
            while (keys.hasNext()) {
                String key = keys.next();
                extractErrorMessages(obj.get(key), key, collector, cache, mode);
            }
        } else if (json instanceof JSONArray) {
            JSONArray array = (JSONArray) json;
            for (int i = 0; i < array.length(); i++) {
                extractErrorMessages(array.get(i), parentKey, collector, cache, mode);
            }
        } else if (json instanceof String) {
            String message = (String) json;
            String finalMessage;
            if (Objects.requireNonNull(mode) == ErrorMessageMode.KEY_AND_MESSAGE) {
                finalMessage = parentKey == null ? message : parentKey + " : " + message;
            } else {
                finalMessage = message;
            }
            if (cache.add(finalMessage)) {
                collector.append(finalMessage).append("\n");
            }
        }
    }

    public void set_logout(){
        loged_edit.putString(SET_TOKEN, "");
        loged_edit.putString(SET_ROLE, "");
        loged_edit.apply();
    }
    public void process_login(String usern, String pwd, JSONObject data){
        Log.i("kadal", data.toString());
        String token;
        DT_user dt;
        try {
            token = data.getString("access_token");
            dt = new Gson().fromJson(data.getString("user"), DT_user.class);
            if(dt != null){
                loged_edit.putString(SET_TOKEN, token);
                loged_edit.putString(SET_ID, dt.getId());
                loged_edit.putString(SET_NAME, dt.getNama());
                loged_edit.putStringSet(SET_ROLE, new HashSet<>(dt.getRoles()));
                loged_edit.putString(SET_USERNAME, usern);
                loged_edit.putString(SET_PASSWORD, pwd);
                loged_edit.apply();
                goto_dashboard();
            }else{
                alert(ths.getString(R.string.error_parsing_data), this::goto_login);
            }
        } catch (JSONException e) {
            //alert(ths.getString(R.string.error_session_login), this::goto_login);
            alert(new Gson().toJson(data), this::goto_login);
        }
    }


    public void goto_login(){
        set_logout();
        ths.finish();
        ths.startActivity(new Intent(ths, Login.class));
    }
    public void goto_dashboard(){
        ths.finish();
        ths.startActivity(new Intent(ths, Beranda.class));
    }
    public void goto_detail_permintaan(String xid){
        Intent intent = new Intent(ths, BerandaDetail.class);
        intent.putExtra("uid", xid);
        ths.startActivity(intent);
    }
    public String getNetworkErrorMessage(Throwable throwable) {
        Throwable t = throwable;
        while (t != null) {
            if (t instanceof java.net.UnknownHostException) {
                return ths.getString(R.string.txt_no_internet);
            }
            if (t instanceof java.net.SocketTimeoutException) {
                return ths.getString(R.string.txt_koneksi_timeout);
            }
            if (t instanceof java.net.ConnectException) {
                return ths.getString(R.string.txt_gagal_koneksi_ke_server);
            }
            if (t instanceof javax.net.ssl.SSLException) {
                return ths.getString(R.string.txt_error_ssl_server);
            }
            t = t.getCause();
        }
        // Error normal: tampilkan pesan asli
        String message = null;
        if (throwable != null) {
            message = throwable.getMessage();
        }
        if (message != null && !message.trim().isEmpty()) {
            return message;
        }
        // Fallback jika pesan asli null atau kosong
        return ths.getString(R.string.error_network);
    }

    public String getFirstErrorMessage(JSONObject error, String key) {
        Object value = error.opt(key);
        if (value instanceof JSONArray) {
            JSONArray arr = (JSONArray) value;
            for (int i = 0; i < arr.length(); i++) {
                String message = arr.optString(i, "");
                if (!message.trim().isEmpty()) {
                    return message;
                }
            }
        } else if (value instanceof String) {
            String message = (String) value;
            if (!message.trim().isEmpty()) {
                return message;
            }
        }
        return null;
    }

    public String formatTanggalManual(String isoDate, boolean showTime, boolean showDayName) {
        return formatTanggalManual(isoDate, showTime, showDayName, false);
    }
    @SuppressLint("DefaultLocale")
    public String formatTanggalManual(String isoDate, boolean showTime, boolean showDayName, boolean showMonthName) {
        try {
            OffsetDateTime dateTime = OffsetDateTime.parse(isoDate);
            // 1-7
            int dayOfWeek = dateTime.getDayOfWeek().getValue();
            int day = dateTime.getDayOfMonth();
            int month = dateTime.getMonthValue();
            int year = dateTime.getYear();
            int hour = 0;
            int minute = 0;
            if(showTime){
                hour = dateTime.getHour();
                minute = dateTime.getMinute();
            }
            // Ambil tanggal target
            LocalDate targetDate = dateTime.toLocalDate();
            LocalDate today = LocalDate.now();
            LocalDate yesterday = today.minusDays(1);
            // set jam
            String time = String.format("%02d:%02d", hour, minute);
            // Jika hari ini
            if (targetDate.equals(today)) {
                return ths.getString(R.string.today)+(showTime?" - "+time:"");
            }
            // Jika kemarin
            if (targetDate.equals(yesterday)) {
                return ths.getString(R.string.yesterday)+(showTime?" - "+time:"");
            }
            // Arr hari
            int[] dayRes = {
                    R.string.day_monday,
                    R.string.day_tuesday,
                    R.string.day_wednesday,
                    R.string.day_thursday,
                    R.string.day_friday,
                    R.string.day_saturday,
                    R.string.day_sunday
            };
            // Arr bulan
            int[] monthRes = {
                    R.string.month_jan,
                    R.string.month_feb,
                    R.string.month_mar,
                    R.string.month_apr,
                    R.string.month_mei,
                    R.string.month_jun,
                    R.string.month_jul,
                    R.string.month_ags,
                    R.string.month_sep,
                    R.string.month_okt,
                    R.string.month_nov,
                    R.string.month_des
            };
            // Res hari
            String tanggal;
            if (showMonthName) {
                String namaBulan = ths.getString(monthRes[month - 1]);
                tanggal = day + " " + namaBulan + " " + year;
            } else {
                tanggal = String.format("%02d/%02d/%04d", day, month, year);
            }
            // ===== TAMBAH NAMA HARI =====
            if (showDayName) {
                String hari = ths.getString(dayRes[dayOfWeek - 1]);
                tanggal = hari + ", " + tanggal;
            }
            // ===== TAMBAH JAM =====
            if (showTime) {
                tanggal += " - " + time;
            }
            return tanggal;
        } catch (Exception e) {
            return "-";
        }
    }

    public void genStatusPermintaan(String status, TextView txt_status){
        if(status == null) status="";
        switch (status) {
            case "draft":
                txt_status.setBackgroundTintList(ColorStateList.valueOf(ths.getColor(R.color.bg_disabled)));
                txt_status.setTextColor(ColorStateList.valueOf(ths.getColor(R.color.text)));
                break;
            case "diajukan":
                txt_status.setBackgroundTintList(ColorStateList.valueOf(ths.getColor(R.color.warning_soft)));
                txt_status.setTextColor(ColorStateList.valueOf(ths.getColor(R.color.text)));
                break;
            case "diverifikasi":
                txt_status.setBackgroundTintList(ColorStateList.valueOf(ths.getColor(R.color.warning)));
                txt_status.setTextColor(ColorStateList.valueOf(ths.getColor(R.color.dark)));
                break;
            case "ditolak":
                txt_status.setBackgroundTintList(ColorStateList.valueOf(ths.getColor(R.color.danger)));
                txt_status.setTextColor(ColorStateList.valueOf(ths.getColor(R.color.white)));
                break;
            case "disetujui":
                txt_status.setBackgroundTintList(ColorStateList.valueOf(ths.getColor(R.color.primary)));
                txt_status.setTextColor(ColorStateList.valueOf(ths.getColor(R.color.white)));
                break;
            case "dikerjakan":
                txt_status.setBackgroundTintList(ColorStateList.valueOf(ths.getColor(R.color.info)));
                txt_status.setTextColor(ColorStateList.valueOf(ths.getColor(R.color.white)));
                break;
            case "selesai":
                txt_status.setBackgroundTintList(ColorStateList.valueOf(ths.getColor(R.color.success)));
                txt_status.setTextColor(ColorStateList.valueOf(ths.getColor(R.color.white)));
                break;
        }
    }
}