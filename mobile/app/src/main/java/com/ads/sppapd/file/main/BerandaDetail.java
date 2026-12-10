package com.ads.sppapd.file.main;

import android.annotation.SuppressLint;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.ColorStateList;
import android.database.sqlite.SQLiteDatabase;
import android.os.Bundle;
import android.view.Gravity;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.OnBackPressedDispatcher;
import androidx.appcompat.app.AppCompatActivity;
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout;

import com.ads.sppapd.R;
import com.ads.sppapd.config.Helper;
import com.ads.sppapd.config.HelperApiGet;
import com.ads.sppapd.config.HelperApiPatch;
import com.ads.sppapd.config.OnSingleClick;
import com.bumptech.glide.Glide;
import com.google.android.material.chip.ChipGroup;
import com.google.gson.Gson;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;

public class BerandaDetail extends AppCompatActivity {
    Helper $;
    HelperApiGet $API_GET;
    HelperApiPatch $API_PATCH;
    SharedPreferences loged;
    SharedPreferences.Editor loged_edit;
    ImageView nav_back;
    Button btn_milik_saya, btn_share, btn_ubah, btn_hapus;
    TextView txt_license_plate, txt_responsibility, txt_kapasitas_muatan, txt_merek, txt_warna;
    ScrollView scrl_share;
    LinearLayout lin_list, lin_milik_saya;
    LinearLayout.LayoutParams lparam;
    String uid="0", asal="";
    boolean isAktif=true;
    LinearLayout lin_komoditas;
    LinearLayout lin_title;
    SwipeRefreshLayout swipeRefresh;
    LinearLayout kolom_komoditas;
    LinearLayout lin_off;
    TextView txt_error;
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE);
        setContentView(R.layout.activity_beranda_detail);
        $ = new Helper(this);
        $API_GET = new HelperApiGet(this, $);
        $API_PATCH = new HelperApiPatch(this, $);
        // set preff
        loged = getSharedPreferences("USER", MODE_PRIVATE);
        loged_edit = loged.edit();
        // get intent
        asal = (getIntent().getStringExtra("asal") != null ? getIntent().getStringExtra("asal") : "");
        uid = getIntent().getStringExtra("uid");
        if(uid==null){
            uid="0";
        }
        // init variabel
        nav_back=findViewById(R.id.nav_back);
        lin_title = findViewById(R.id.lin_title);
        btn_milik_saya=findViewById(R.id.btn_milik_saya);
        btn_share=findViewById(R.id.btn_share);
        btn_ubah=findViewById(R.id.btn_ubah);
        btn_hapus=findViewById(R.id.btn_hapus);
        txt_license_plate=findViewById(R.id.txt_license_plate);
        txt_responsibility=findViewById(R.id.txt_responsibility);
        txt_kapasitas_muatan=findViewById(R.id.txt_kapasitas_muatan);
        txt_merek=findViewById(R.id.txt_merek);
        txt_warna=findViewById(R.id.txt_warna);
        scrl_share=findViewById(R.id.scrl_share);
        lin_list=findViewById(R.id.lin_list);
        lin_milik_saya=findViewById(R.id.lin_milik_saya);
        lin_komoditas=findViewById(R.id.lin_komoditas);
        kolom_komoditas=findViewById(R.id.kolom_komoditas);
        //lin_off=findViewById(R.id.lin_off);
        txt_error=findViewById(R.id.txt_error);
        // set default variable
        lparam=new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lparam.setMargins(0, 0, 0, 20);
        // set default variable
        lin_milik_saya.setVisibility(View.VISIBLE);
        scrl_share.setVisibility(View.GONE);
        btn_milik_saya.setBackgroundTintList(ColorStateList.valueOf(getColor(R.color.tab_bg)));
        btn_milik_saya.setTextColor(ColorStateList.valueOf(getColor(R.color.white)));
        btn_share.setBackgroundTintList(ColorStateList.valueOf(getColor(R.color.white)));
        btn_share.setTextColor(ColorStateList.valueOf(getColor(R.color.text)));
        btn_ubah.setVisibility(View.GONE);
        txt_error.setVisibility(View.GONE);
        // event click button
        btn_milik_saya.setOnClickListener(new OnSingleClick() {
            @Override
            public void onSingleClick(View v) {
                /*if(!isAktif){
                    isAktif=true;
                    reset_tab();
                }*/
            }
        });
        btn_share.setOnClickListener(new OnSingleClick() {
            @Override
            public void onSingleClick(View v) {
                /*if(isAktif){
                    isAktif=false;
                    reset_tab();
                }*/
            }
        });
       /* btn_hapus.setOnClickListener(new OnSingleClick() {
            @Override
            public void onSingleClick(View v) {
                if(isOffline){
                    $.alert(getString(R.string.alert_mode_offline_data));
                }else {
                    $.alert(getString(R.string.deff_alert_hapus), () -> set_hapus(), () -> {});
                }
            }
        });
        btn_ubah.setOnClickListener(new OnSingleClick() {
            @Override
            public void onSingleClick(View v) {
                if(isOffline){
                    $.alert(getString(R.string.alert_mode_offline_data));
                }else {
                    Intent intent = new Intent(BerandaDetail.this, BerandaDetail.class);
                    intent.putExtra("asal", "detail_angkutan");
                    intent.putExtra("is_ubah", true);
                    intent.putExtra("data", new Gson().toJson(xdata));
                    startActivity(intent);
                }
            }
        });*/
        // onbackpress
        nav_back.setOnClickListener(new OnSingleClick() {
            @Override
            public void onSingleClick(View v) {
                before_back();
            }
        });
        OnBackPressedDispatcher onBackPressedDispatcher = getOnBackPressedDispatcher();
        onBackPressedDispatcher.addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                before_back();
            }
        });
        // swipe refresh
        swipeRefresh = findViewById(R.id.swipeRefresh);
        //swipeRefresh.setOnRefreshListener(this::get_angkutan);
        // init data
        //get_angkutan();
    }
    boolean is_need_reload=false;
    private void before_back(){
        finish();
        if(asal.equals("crud") || is_need_reload){
            $.goto_dashboard();
        }
    }
    /*@SuppressLint("UseCompatTextViewDrawableApis")
    private void reset_tab(){
        if(isAktif){
            // set btn
            btn_milik_saya.setBackgroundTintList(ColorStateList.valueOf(getColor(R.color.tab_bg)));
            btn_milik_saya.setTextColor(ColorStateList.valueOf(getColor(R.color.white)));
            btn_share.setBackgroundTintList(ColorStateList.valueOf(getColor(R.color.white)));
            btn_share.setTextColor(ColorStateList.valueOf(getColor(R.color.text)));
            // lin btn
            lin_milik_saya.setVisibility(View.VISIBLE);
            scrl_share.setVisibility(View.GONE);
        }else{
            // set btn
            btn_milik_saya.setBackgroundTintList(ColorStateList.valueOf(getColor(R.color.white)));
            btn_milik_saya.setTextColor(ColorStateList.valueOf(getColor(R.color.text)));
            btn_share.setBackgroundTintList(ColorStateList.valueOf(getColor(R.color.tab_bg)));
            btn_share.setTextColor(ColorStateList.valueOf(getColor(R.color.white)));
            // lin btn
            lin_milik_saya.setVisibility(View.GONE);
            scrl_share.setVisibility(View.VISIBLE);
        }
        // get API
        get_angkutan();
    }
    private void get_angkutan(){
        swipeRefresh.setRefreshing(false);
        btn_share.setVisibility(View.GONE);
        btn_share.setText(getString(R.string.i_share_to));
        // set mode offline
        if(!isOffline) {
            $API_GET.getObject(Helper.API_VERSION + "transport/" + uid + "/", null, $API_GET.normal(), data -> {
                // get data
                xdata = new Gson().fromJson(data.toString(), DT_angkutan.class);
                render_data();
            });
        }else{
            xdata = db_helper.get_angkutan_detail(db,uid);
            render_data();
        }
    }
    @SuppressLint("SetTextI18n")
    private void render_data(){
        if(xdata != null){
            // set UI - Detail
            txt_license_plate.setText(xdata.getLicense_plate() != null ? xdata.getLicense_plate() : "-");
            if(xdata.getResponsibility() != null){
                $$$.set_responility_angkutan(xdata.getResponsibility(), txt_responsibility);
            }
            txt_kapasitas_muatan.setText(xdata.getCapacity() != null ? $.separator(xdata.getCapacity(),2) : "-");
            txt_merek.setText(xdata.getMake() != null ? xdata.getMake() : "-");
            if(xdata.getMake().equals(getString(R.string.lainnya_default))){
                txt_merek.setText(getString(R.string.lainnya)+" - "+xdata.getMake_other());
            }
            txt_warna.setText(xdata.getColour() != null ? xdata.getColour() : "-");
            $$$.set_view_komoditas(lin_komoditas, xdata.getType_commodity(), false);
            // set Owned
            lin_list.removeAllViews();
            if(xdata.isOwned()){
                if(!isOffline) btn_ubah.setVisibility(View.VISIBLE);
                // share UI
                List<DT_shared_with> xdts = xdata.getShared_with();
                if(xdts != null){
                    // parse share
                    int cc=xdts.size();
                    if(cc > 0){
                        for (DT_shared_with dt : xdts) {
                            @SuppressLint("InflateParams") LinearLayout v = (LinearLayout) LayoutInflater.from(this).inflate(R.layout.item_kontak, null, false);
                            lin_list.addView(v, lparam);
                            // init variable
                            ImageView img_foto=v.findViewById(R.id.img_foto);
                            TextView txt_nama=v.findViewById(R.id.txt_nama);
                            TextView txt_no_hp=v.findViewById(R.id.txt_no_hp);
                            ChipGroup list_role=v.findViewById(R.id.list_role);
                            TextView txt_status=v.findViewById(R.id.txt_status);
                            Button btn_batal=v.findViewById(R.id.btn_batal);
                            Button btn_tambah=v.findViewById(R.id.btn_tambah);
                            // set default
                            list_role.setVisibility(View.GONE);
                            list_role.removeAllViews();
                            txt_status.setVisibility(View.GONE);
                            btn_batal.setVisibility(View.GONE);
                            btn_tambah.setVisibility(View.GONE);
                            // set variable
                            String image=dt.getImage();
                            if (image != null) {
                                image = image.trim();
                            }
                            if (image != null && !image.isEmpty() && !image.equalsIgnoreCase("null") && !image.equals("-") && !image.equals("0")) {
                                Glide.with(img_foto) // 🔥 penting
                                        .load(image)
                                        .placeholder(R.drawable.ic_user)
                                        .error(R.drawable.ic_user)
                                        .into(img_foto);
                            }
                            txt_no_hp.setVisibility(View.GONE);
                            txt_nama.setText(dt.getName() != null ? dt.getName() : "");
                            if(dt.getPhone_number() != null){
                                txt_no_hp.setVisibility(View.VISIBLE);
                                txt_no_hp.setText(dt.getPhone_number() != null ? dt.getPhone_number() : "");
                            }
                            // set mode offline
                            if(!isOffline) {
                                // event click button
                                if (dt.getId() != null) {
                                    btn_batal.setVisibility(View.VISIBLE);
                                    btn_batal.setText(getString(R.string.txt_btn_hapus));
                                    btn_batal.setOnClickListener(new OnSingleClick() {
                                        @Override
                                        public void onSingleClick(View v) {
                                            $.alert(getString(R.string.deff_alert_hapus), () -> set_update_share(dt.getId(), xdata), () -> {});
                                        }
                                    });
                                }
                            }
                        }
                        btn_share.setVisibility(View.VISIBLE);
                        btn_share.setText(getString(R.string.i_share_to)+" ("+cc+")");
                    }
                }else{
                    TextView tv = new TextView(this);
                    tv.setText(getString(R.string.txt_empty_data));
                    tv.setLayoutParams(new LinearLayout.LayoutParams(
                            LinearLayout.LayoutParams.MATCH_PARENT,
                            LinearLayout.LayoutParams.WRAP_CONTENT
                    ));
                    tv.setGravity(Gravity.CENTER);
                    // add view kalo koosng
                    lin_list.addView(tv,lparam);
                }
            }else{
                lin_milik_saya.setVisibility(View.VISIBLE);
                scrl_share.setVisibility(View.GONE);
                btn_milik_saya.setVisibility(View.GONE);
                btn_share.setVisibility(View.GONE);
                btn_ubah.setVisibility(View.GONE);
            }
        }
    }
    private void set_hapus(){
        if(isOffline){
            $.alert(getString(R.string.alert_mode_offline_data));
        }else {
            $.custom_post_with_delete(Helper.API_VERSION+"transport/"+uid+"/",  new HashMap<>(),()->{
                is_need_reload=true;
                before_back();
            });
        }
    }
    private void set_update_share(String user_id, DT_angkutan angkutan) {
        if (angkutan == null) {
            get_angkutan();
            return;
        }
        // pre sharedWith
        List<String> sharedWith = new ArrayList<>();
        // Existing shared
        if (angkutan.getShared_with() != null) {
            for (DT_shared_with dt : angkutan.getShared_with()) {
                if (dt == null || dt.getId() == null) continue;
                if (!dt.getId().equals(user_id)) {
                    sharedWith.add(dt.getId());
                }
            }
        }
        // Parameter JSON
        HashMap<String, Object> paramObj = new HashMap<>();
        paramObj.put("shared_with", sharedWith);
        // PATCH
        $API_PATCH.patch(
            true,
            Helper.API_VERSION + "transport/" + uid + "/",
            null,
            paramObj,
            data -> {
                if(sharedWith.isEmpty()){
                    isAktif = true;
                }
                reset_tab();
                is_need_reload=true;
            },
            error -> {
                /// default error
                $API_PATCH.set_defailt_error(txt_error, error);
            }
        );
    }*/
}