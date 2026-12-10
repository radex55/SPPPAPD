package com.ads.sppapd.file.onboarding;

import android.annotation.SuppressLint;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.TextView;

import androidx.activity.OnBackPressedCallback;
import androidx.activity.OnBackPressedDispatcher;
import androidx.appcompat.app.AppCompatActivity;

import com.ads.sppapd.R;
import com.ads.sppapd.config.Helper;
import com.ads.sppapd.config.HelperApiPost;
import com.ads.sppapd.config.OnSingleClick;

import java.util.Arrays;
import java.util.HashMap;
import java.util.UUID;

public class Login extends AppCompatActivity {
    Helper $;
    HelperApiPost $API_POST;
    SharedPreferences loged;
    SharedPreferences.Editor loged_edit;
    EditText edt_no_hp, edt_pass, edt_pass_dot;
    ImageView btn_show_password;
    Button btn_masuk;
    boolean pass_show = false;
    boolean first_create = true;
    TextView txt_error_no_hp;
    TextView txt_error;
    String devID="",devNM="";
    @SuppressLint("SetTextI18n")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE);
        setContentView(R.layout.activity_login);
        $ = new Helper(this);
        $API_POST = new HelperApiPost(this, $);
        // set preff
        loged = getSharedPreferences("USER", MODE_PRIVATE);
        loged_edit = loged.edit();
        // init variabel
        edt_no_hp = findViewById(R.id.edt_no);
        edt_pass = findViewById(R.id.edt_pass);
        edt_pass_dot = findViewById(R.id.edt_pass_dot);
        btn_show_password = findViewById(R.id.btn_show_password);
        btn_masuk = findViewById(R.id.btn_masuk);
        txt_error_no_hp = findViewById(R.id.txt_error_no_hp);
        txt_error = findViewById(R.id.txt_error);
        // set default
        devNM = Build.MANUFACTURER + " " + Build.MODEL;
        devID = loged.getString($.SET_DEVICE_ID,"");
        if(devID.isEmpty()){
            devID = UUID.randomUUID().toString();
            loged_edit.putString($.SET_DEVICE_ID, devID);
            loged_edit.apply();
        }
        // event click button
        btn_show_password.setOnClickListener(new OnSingleClick() {
            @SuppressLint("UseCompatLoadingForDrawables")
            @Override
            public void onSingleClick(View v) {
                if (pass_show) {
                    pass_show = false;
                    int cursorPosition = edt_pass.getSelectionStart();
                    edt_pass_dot.setText(edt_pass.getText());
                    edt_pass.setVisibility(View.GONE);
                    edt_pass_dot.setVisibility(View.VISIBLE);
                    edt_pass_dot.requestFocus();
                    edt_pass_dot.setSelection(cursorPosition);
                    btn_show_password.setImageDrawable(getDrawable(R.drawable.ic_mata));
                } else {
                    pass_show = true;
                    int cursorPosition = edt_pass_dot.getSelectionStart();
                    edt_pass.setText(edt_pass_dot.getText());
                    edt_pass_dot.setVisibility(View.GONE);
                    edt_pass.setVisibility(View.VISIBLE);
                    edt_pass.requestFocus();
                    edt_pass.setSelection(cursorPosition);
                    btn_show_password.setImageDrawable(getDrawable(R.drawable.ic_mata_coret));
                }
            }
        });
        btn_masuk.setOnClickListener(new OnSingleClick() {
            @Override
            public void onSingleClick(View v) {
                $.hideKeyboardManual(v);
                reset_error();
                if (edt_no_hp.getText().toString().isEmpty()) {
                    $.hideKeyboardManual(v);
                    $.error_show(txt_error_no_hp, getString(R.string.txt_err_no_hp_empty));
                } else {
                    txt_error_no_hp.setVisibility(View.GONE);
                    String pass = pass_show ? edt_pass.getText().toString() : edt_pass_dot.getText().toString();
                    if (pass.isEmpty()) {
                        $.hideKeyboardManual(v);
                        $.error_show(txt_error, getString(R.string.txt_err_password_empty));
                    } else {
                        $.hideKeyboardManual(v);
                        txt_error.setVisibility(View.GONE);
                        set_login(edt_no_hp.getText().toString().toLowerCase(), pass);
                    }
                }
            }
        });
        // set form no hp
        if(first_create){
            first_create = false;
            String no_hp = loged.getString($.SET_USERNAME,"");
            if (!Arrays.asList(new String[]{"null", "-", ""}).contains(no_hp)) {
                edt_no_hp.setText(no_hp);
            }
            String pwd = loged.getString($.SET_PASSWORD,"");
            if (!Arrays.asList(new String[]{"null", "-", ""}).contains(pwd)) {
                edt_pass.setText(pwd);
                edt_pass_dot.setText(pwd);
            }
            // if not empty
            if(!no_hp.isEmpty() && !pwd.isEmpty()){
                btn_masuk.performClick();
            }
        }
        // onbackpress
        OnBackPressedDispatcher onBackPressedDispatcher = getOnBackPressedDispatcher();
        onBackPressedDispatcher.addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                before_back();
            }
        });
    }
    private void before_back(){
        $.set_logout();
        finishAffinity();
    }
    private void reset_error(){
        txt_error_no_hp.setVisibility(View.GONE);
        txt_error.setVisibility(View.GONE);
    }
    private void set_login(String username, String pwd){
        $API_POST.post(
            true,
            $.URL_LOGIN,
            new HashMap<>() {{
                put("username", username);
                put("password", pwd);
                put("device_id", loged.getString($.SET_DEVICE_ID, devID));
                put("device_name", devNM);
            }},
            null,
            data -> $.process_login(username, pwd, data),
            error -> {
                // error field
                boolean hasFieldError = false;
                // username
                String usernameError = $.getFirstErrorMessage(error, "username");
                if (usernameError != null) {
                    $.error_show(txt_error_no_hp, usernameError);
                    hasFieldError = true;
                }
                // password
                String passwordError = $.getFirstErrorMessage(error, "password");
                if (passwordError != null) {
                    $.error_show(txt_error, passwordError);
                    hasFieldError = true;
                }
                // Default error hanya jika tidak ada field error yang ditangani
                if (!hasFieldError) {
                    $API_POST.set_defailt_error(txt_error, error);
                }
            }
        );
    }
}