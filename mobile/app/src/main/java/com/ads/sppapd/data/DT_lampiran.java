package com.ads.sppapd.data;

public class DT_lampiran {
    String id, nama_file, mime_type, ukuran_byte, download_url;

    public DT_lampiran(String id, String nama_file, String mime_type, String ukuran_byte, String download_url) {
        this.id = id;
        this.nama_file = nama_file;
        this.mime_type = mime_type;
        this.ukuran_byte = ukuran_byte;
        this.download_url = download_url;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getNama_file() {
        return nama_file;
    }

    public void setNama_file(String nama_file) {
        this.nama_file = nama_file;
    }

    public String getMime_type() {
        return mime_type;
    }

    public void setMime_type(String mime_type) {
        this.mime_type = mime_type;
    }

    public String getUkuran_byte() {
        return ukuran_byte;
    }

    public void setUkuran_byte(String ukuran_byte) {
        this.ukuran_byte = ukuran_byte;
    }

    public String getDownload_url() {
        return download_url;
    }

    public void setDownload_url(String download_url) {
        this.download_url = download_url;
    }
}
