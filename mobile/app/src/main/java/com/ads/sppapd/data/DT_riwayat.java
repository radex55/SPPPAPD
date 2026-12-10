package com.ads.sppapd.data;

public class DT_riwayat {
    String id, status_dari, status_ke, catatan, waktu;
    DT_user aktor;

    public DT_riwayat(String id, String status_dari, String status_ke, String catatan, String waktu, DT_user aktor) {
        this.id = id;
        this.status_dari = status_dari;
        this.status_ke = status_ke;
        this.catatan = catatan;
        this.waktu = waktu;
        this.aktor = aktor;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getStatus_dari() {
        return status_dari;
    }

    public void setStatus_dari(String status_dari) {
        this.status_dari = status_dari;
    }

    public String getStatus_ke() {
        return status_ke;
    }

    public void setStatus_ke(String status_ke) {
        this.status_ke = status_ke;
    }

    public String getCatatan() {
        return catatan;
    }

    public void setCatatan(String catatan) {
        this.catatan = catatan;
    }

    public String getWaktu() {
        return waktu;
    }

    public void setWaktu(String waktu) {
        this.waktu = waktu;
    }

    public DT_user getAktor() {
        return aktor;
    }

    public void setAktor(DT_user aktor) {
        this.aktor = aktor;
    }
}
