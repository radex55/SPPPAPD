package com.ads.sppapd.data;

public class DT_perangkat_daerah {
    String id, nama, kode, jenis, users_count, permintaan_count, created_at, updated_at;

    public DT_perangkat_daerah(String id, String nama, String kode, String jenis, String users_count, String permintaan_count, String created_at, String updated_at) {
        this.id = id;
        this.nama = nama;
        this.kode = kode;
        this.jenis = jenis;
        this.users_count = users_count;
        this.permintaan_count = permintaan_count;
        this.created_at = created_at;
        this.updated_at = updated_at;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getNama() {
        return nama;
    }

    public void setNama(String nama) {
        this.nama = nama;
    }

    public String getKode() {
        return kode;
    }

    public void setKode(String kode) {
        this.kode = kode;
    }

    public String getJenis() {
        return jenis;
    }

    public void setJenis(String jenis) {
        this.jenis = jenis;
    }

    public String getUsers_count() {
        return users_count;
    }

    public void setUsers_count(String users_count) {
        this.users_count = users_count;
    }

    public String getPermintaan_count() {
        return permintaan_count;
    }

    public void setPermintaan_count(String permintaan_count) {
        this.permintaan_count = permintaan_count;
    }

    public String getCreated_at() {
        return created_at;
    }

    public void setCreated_at(String created_at) {
        this.created_at = created_at;
    }

    public String getUpdated_at() {
        return updated_at;
    }

    public void setUpdated_at(String updated_at) {
        this.updated_at = updated_at;
    }
}
