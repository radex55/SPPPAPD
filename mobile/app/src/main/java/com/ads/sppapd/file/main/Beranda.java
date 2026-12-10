package com.ads.sppapd.file.main;

import android.annotation.SuppressLint;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.view.Gravity;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

import androidx.activity.OnBackPressedCallback;
import androidx.activity.OnBackPressedDispatcher;
import androidx.appcompat.app.AppCompatActivity;
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout;

import com.ads.sppapd.data.DT_paginate;
import com.ads.sppapd.data.DT_permintaan;
import com.ads.sppapd.R;
import com.ads.sppapd.config.Helper;
import com.ads.sppapd.config.HelperApiGet;
import com.ads.sppapd.config.OnSingleClick;
import com.google.gson.Gson;
import com.google.gson.reflect.TypeToken;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

public class Beranda extends AppCompatActivity {
    Helper $;
    HelperApiGet $API_GET;
    SharedPreferences loged;
    SharedPreferences.Editor loged_edit;
    LinearLayout lin_list;
    LinearLayout.LayoutParams lparam;
    int page=1;
    LinearLayout lin_profile;
    SwipeRefreshLayout swipeRefresh;
    Button btn_read_more;
    TextView txt_nama, txt_role;
    @SuppressLint("SetTextI18n")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE);
        setContentView(R.layout.activity_beranda);
        $ = new Helper(this);
        $API_GET = new HelperApiGet(this, $);
        // set preff
        loged = getSharedPreferences("USER", MODE_PRIVATE);
        loged_edit = loged.edit();
        // init variabel
        lin_profile = findViewById(R.id.lin_profile);
        txt_nama = findViewById(R.id.txt_nama);
        txt_role = findViewById(R.id.txt_role);
        lin_list = findViewById(R.id.lin_list);
        btn_read_more = findViewById(R.id.btn_read_more);
        // set default variable
        lparam=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lparam.setMargins(0, 0, 0, 20);
        String name=loged.getString($.SET_NAME,"");
        String nama="";
        if (!Arrays.asList(new String[]{"null", "-", "0"}).contains(name)) {
            nama=name;
        }
        txt_nama.setText(nama);
        StringBuilder txtRole=new StringBuilder();
        Set<String> rolesSet = loged.getStringSet($.SET_ROLE, new HashSet<>());
        if(!rolesSet.isEmpty()){
            if(rolesSet.size() == 1){
                // single role
                String role = rolesSet.iterator().next();
                // custom cek role
                txtRole.append(role);
            }else{
                // parse role
                for (String role : rolesSet) {
                    if (!role.isEmpty()) {
                        // custom cek role
                        if(txtRole.toString().trim().isEmpty()){
                            txtRole.append(role);
                        }else{
                            txtRole.append(", ").append(role);
                        }
                    }
                }
            }
        }
        txt_role.setText(txtRole);
        // event click button
        btn_read_more.setOnClickListener(new OnSingleClick() {
            @Override
            public void onSingleClick(View v) {
                $.hideKeyboardManual(v);
                btn_read_more.setVisibility(View.GONE);
                page += 1;
                get_permintaan();
            }
        });
        // onbackpress
        OnBackPressedDispatcher onBackPressedDispatcher = getOnBackPressedDispatcher();
        onBackPressedDispatcher.addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                finishAffinity();
            }
        });
        // swipe refresh
        swipeRefresh = findViewById(R.id.swipeRefresh);
        swipeRefresh.setOnRefreshListener(()->{
            page=1;
            get_permintaan();
        });
    }
    ArrayList<DT_permintaan> all_data;
    private void get_permintaan(){
        swipeRefresh.setRefreshing(false);
        // permintaan
        Map<String, Object> queryMap = new HashMap<>();
        queryMap.put("page", page);
        queryMap.put("per_page", $.DEFFAULT_PAGINATION);
        $API_GET.getObject(Helper.API_VERSION + "permintaan/", queryMap, $API_GET.normal(), data -> {
            if (page == 1) {
                // clear data
                lin_list.removeAllViews();
            }
            // get data
            all_data = new Gson().fromJson(data.getString("items"), new TypeToken<ArrayList<DT_permintaan>>() {}.getType());
            render_permintaan();
            // set paginate
            DT_paginate paginate = new Gson().fromJson(data.getString("meta"), DT_paginate.class);
            if(paginate.getLast_page() <= 1){
                btn_read_more.setVisibility(View.GONE);
            }else{
                if(paginate.getCurrent_page() != paginate.getLast_page()){
                    btn_read_more.setVisibility(View.VISIBLE);
                }else{
                    btn_read_more.setVisibility(View.GONE);
                }
            }
        });
    }
    @SuppressLint("SetTextI18n")
    private void render_permintaan(){
        for (DT_permintaan dt : all_data) {
            @SuppressLint("InflateParams") LinearLayout v = (LinearLayout) LayoutInflater.from(this).inflate(R.layout.item_list, null, false);
            lin_list.addView(v, lparam);
            // init variable
            TextView txt_nomor = v.findViewById(R.id.txt_nomor);
            txt_nomor.setText(dt.getNomor());
            TextView txt_tgl = v.findViewById(R.id.txt_tgl);
            txt_tgl.setText($.formatTanggalManual(dt.getCreated_at(),true, true));
            TextView txt_judul = v.findViewById(R.id.txt_judul);
            txt_judul.setText(dt.getJudul());
            TextView txt_des = v.findViewById(R.id.txt_des);
            txt_des.setText(dt.getDeskripsi());
            TextView txt_status = v.findViewById(R.id.txt_status);
            txt_status.setText(dt.getStatus_label());
            $.genStatusPermintaan(dt.getStatus(), txt_status);
            // event click
            String uid = (dt.getId() != null ? dt.getId() : "");
            v.setOnClickListener(new OnSingleClick() {
                @Override
                public void onSingleClick(View v) {
                    $.hideKeyboardManual(v);
                    $.goto_detail_permintaan(uid);
                }
            });
        }
        // jika page=1 & data kosong
        if (page == 1 && all_data.isEmpty()) {
            TextView tv = new TextView(this);
            tv.setText(getString(R.string.txt_empty_data));
            tv.setLayoutParams(new LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT
            ));
            tv.setGravity(Gravity.CENTER);
            // add view kalo koosng
            lin_list.addView(tv, lparam);
        }
    }
    @Override
    protected void onResume() {
        super.onResume();
        get_permintaan();
    }
}