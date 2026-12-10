package com.ads.sppapd.data;

import java.util.List;

public class DT_user {
    String id, nama, username, email, perangkat_daerah_id;
    List<String> roles;

    public DT_user(String id, String nama, String username, String email, String perangkat_daerah_id, List<String> roles) {
        this.id = id;
        this.nama = nama;
        this.username = username;
        this.email = email;
        this.perangkat_daerah_id = perangkat_daerah_id;
        this.roles = roles;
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

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPerangkat_daerah_id() {
        return perangkat_daerah_id;
    }

    public void setPerangkat_daerah_id(String perangkat_daerah_id) {
        this.perangkat_daerah_id = perangkat_daerah_id;
    }

    public List<String> getRoles() {
        return roles;
    }

    public void setRoles(List<String> roles) {
        this.roles = roles;
    }
}
