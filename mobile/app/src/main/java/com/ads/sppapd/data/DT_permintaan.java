package com.ads.sppapd.data;

import java.util.ArrayList;
import java.util.List;

public class DT_permintaan {
    String id, nomor, judul, jenis, deskripsi, target_tanggal, prioritas, status, status_label, jumlah_pengajuan;
    DT_perangkat_daerah perangkat_daerah;
    ArrayList<DT_lampiran> lampiran;
    String created_at, updated_at;

    public DT_permintaan(String id, String nomor, String judul, String jenis, String deskripsi, String target_tanggal, String prioritas, String status, String status_label, String jumlah_pengajuan, DT_perangkat_daerah perangkat_daerah, ArrayList<DT_lampiran> lampiran, String created_at, String updated_at) {
        this.id = id;
        this.nomor = nomor;
        this.judul = judul;
        this.jenis = jenis;
        this.deskripsi = deskripsi;
        this.target_tanggal = target_tanggal;
        this.prioritas = prioritas;
        this.status = status;
        this.status_label = status_label;
        this.jumlah_pengajuan = jumlah_pengajuan;
        this.perangkat_daerah = perangkat_daerah;
        this.lampiran = lampiran;
        this.created_at = created_at;
        this.updated_at = updated_at;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getNomor() {
        return nomor;
    }

    public void setNomor(String nomor) {
        this.nomor = nomor;
    }

    public String getJudul() {
        return judul;
    }

    public void setJudul(String judul) {
        this.judul = judul;
    }

    public String getJenis() {
        return jenis;
    }

    public void setJenis(String jenis) {
        this.jenis = jenis;
    }

    public String getDeskripsi() {
        return deskripsi;
    }

    public void setDeskripsi(String deskripsi) {
        this.deskripsi = deskripsi;
    }

    public String getTarget_tanggal() {
        return target_tanggal;
    }

    public void setTarget_tanggal(String target_tanggal) {
        this.target_tanggal = target_tanggal;
    }

    public String getPrioritas() {
        return prioritas;
    }

    public void setPrioritas(String prioritas) {
        this.prioritas = prioritas;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getStatus_label() {
        return status_label;
    }

    public void setStatus_label(String status_label) {
        this.status_label = status_label;
    }

    public String getJumlah_pengajuan() {
        return jumlah_pengajuan;
    }

    public void setJumlah_pengajuan(String jumlah_pengajuan) {
        this.jumlah_pengajuan = jumlah_pengajuan;
    }

    public DT_perangkat_daerah getPerangkat_daerah() {
        return perangkat_daerah;
    }

    public void setPerangkat_daerah(DT_perangkat_daerah perangkat_daerah) {
        this.perangkat_daerah = perangkat_daerah;
    }

    public ArrayList<DT_lampiran> getLampiran() {
        return lampiran;
    }

    public void setLampiran(ArrayList<DT_lampiran> lampiran) {
        this.lampiran = lampiran;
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
