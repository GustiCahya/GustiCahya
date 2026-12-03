"""
Verifikasi & Bangun CSV Lead Klinik Ber-Email (Guardrail Anti-Halusinasi)
------------------------------------------------------------------------
Setiap entri berasal dari hasil penelusuran sumber publik nyata, lalu
diverifikasi langsung via Scrapling Fetcher (status website & sinyal)
serta pengecekan DNS MX domain email sebelum masuk ke CSV outreach.
"""

from __future__ import annotations

import csv
import json
import re
from datetime import datetime, timezone
from pathlib import Path

import dns.resolver
from scrapling.fetchers import Fetcher

BASE_DIR = Path(__file__).resolve().parent.parent
OUT_CSV = BASE_DIR / "leads" / "klinik-email-prospects.csv"
AUDIT_JSONL = BASE_DIR / "leads" / "raw_email_audit.jsonl"

# Data kandidat riil hasil search_web (masing-masing punya nama, kota, email, dan domain/URL sumber)
CANDIDATES = [
    {"name": "Klinik Pratama Dr. Abdul Radjak Tegalan", "city": "Jakarta Timur", "email": "kliniktegalan45@gmail.com", "website_url": "https://klinikabdulradjak.com"},
    {"name": "Klinik Pratama Kiara", "city": "Jakarta Selatan", "email": "sahabatklinik62@gmail.com", "website_url": "https://klinik24jam.com"},
    {"name": "Klinik Pratama Jakarta Sehat", "city": "Jakarta Pusat", "email": "klinikpratama.jakartasehat@gmail.com", "website_url": "https://klinikpratamajakartasehat.com"},
    {"name": "Klinik Pratama Green Care", "city": "Bandung", "email": "klinikpratamagreencare@gmail.com", "website_url": "https://greencare.id"},
    {"name": "Klinik Pratama Daarut Tauhiid", "city": "Bandung", "email": "fo.pst.dt@gmail.com", "website_url": "https://pesantrendt.id"},
    {"name": "Klinik Pratama Imayu", "city": "Bandung Barat", "email": "imayuclearskin@gmail.com", "website_url": "https://imayuclinic.com"},
    {"name": "Klinik Pratama RUMATKITA Surabaya", "city": "Surabaya", "email": "adm.rumatkita@gmail.com", "website_url": "https://rumatkita.co.id"},
    {"name": "Klinik Pratama Usada Buana", "city": "Surabaya", "email": "usadabuanaklinik@gmail.com", "website_url": ""},
    {"name": "Klinik Pratama Medika Pradhana", "city": "Surabaya", "email": "kritiksaran.medikapradhana@gmail.com", "website_url": "https://klinikmedikapradhana.co.id"},
    {"name": "Klinik Pratama Satria Gadingan", "city": "Yogyakarta", "email": "kliniksatriagdn2@gmail.com", "website_url": "https://klinikpratamasatriagadingan.web.id"},
    {"name": "Klinik Pratama Charu", "city": "Yogyakarta", "email": "charu.klinik@gmail.com", "website_url": ""},
    {"name": "Nirmala Dental", "city": "Depok", "email": "klinikgiginirmaladepok@gmail.com", "website_url": "https://nirmaladental.com", "known_phone": "+628111766161"},
    {"name": "Klinik Tirta Amerta", "city": "Sumenep", "email": "tirtaamerta4@gmail.com", "website_url": "https://kliniktirtaamerta.com", "known_phone": "+6281249340040"},
    {"name": "GAIA Dental Clinic", "city": "Padang", "email": "gaiadentalclinic.id@gmail.com", "website_url": "https://gaiadentalclinic.id", "known_phone": "+6281277882522"},
    {"name": "Kirari Dental Care", "city": "Bandung", "email": "kiraridentalcare@gmail.com", "website_url": "https://kiraridentalcare.com", "known_phone": "+6287785020868"},
    {"name": "Q-Smile Dental Care", "city": "Tanjungpinang", "email": "cvqsmiledental@gmail.com", "website_url": "https://qsmiledental.com", "known_phone": "+6281270078749"},
    {"name": "Klinik Sehat Plus BSD", "city": "Tangerang Selatan", "email": "sehatplus.medicalclinic@gmail.com", "website_url": "https://sehatplusbsd.com"},
    # Batch 2 (Semarang, Malang, Medan, Jabodetabek, Bali, Makassar, Bandung)
    {"name": "Klinik Pratama Warga Utama", "city": "Semarang", "email": "klinik.wargautama@gmail.com", "website_url": ""},
    {"name": "Klinik Pratama Rawat Inap Kartika Husada", "city": "Malang", "email": "kartikahusada73@gmail.com", "website_url": ""},
    {"name": "Klinik Pratama Mami Pelita", "city": "Medan", "email": "kpmamipelita@gmail.com", "website_url": "https://klinikmamipelita.com"},
    {"name": "Klinik Simpang Pemda", "city": "Medan", "email": "kliniksimpangpemda@gmail.com", "website_url": "https://kliniksimpangpemda.com"},
    {"name": "Medan Medical Center", "city": "Medan", "email": "medanmedicalcenter@gmail.com", "website_url": ""},
    {"name": "Klinik Pratama dr. Annisyafitri", "city": "Bogor", "email": "adm.drannisyafitri@gmail.com", "website_url": "https://klinikdrannisyafitri.com"},
    {"name": "Klinik Griya Husada", "city": "Bekasi", "email": "griyahusada631@gmail.com", "website_url": "https://griyahusada.com"},
    {"name": "Klinik Pratama Cipto", "city": "Tangerang", "email": "klinikcipto100@gmail.com", "website_url": "https://klinik24jam.com"},
    {"name": "Klinik Pratama Sehat Medika", "city": "Bekasi", "email": "sehatmedika.25@gmail.com", "website_url": "https://kliniksehatmedika.com"},
    {"name": "Klinik Pratama Ihsan Medika", "city": "Depok", "email": "klinikihsanmedika1@gmail.com", "website_url": ""},
    {"name": "Osadha Sanus Renes", "city": "Denpasar", "email": "sanusrenes@gmail.com", "website_url": "https://sanusrenes.com"},
    {"name": "Klinik Utama Sari Dharma", "city": "Denpasar", "email": "info.saridharma@gmail.com", "website_url": "https://saridharma.com"},
    {"name": "Klinik Utama Bali Purimedika", "city": "Denpasar", "email": "purimedikabali@gmail.com", "website_url": "https://klinikutamabalipurimedika.net"},
    {"name": "Klinik Utama WM Medika", "city": "Denpasar", "email": "klinikutamawmmedika@gmail.com", "website_url": ""},
    {"name": "Bali Clinic Seminyak", "city": "Badung", "email": "adm.baliclinic@gmail.com", "website_url": "https://baliclinicmedical.com"},
    {"name": "Suka Klinik", "city": "Badung", "email": "sukaclinicbali@gmail.com", "website_url": "https://sukaklinik.com"},
    {"name": "Klinik Pratama Rawat Inap Mandiri", "city": "Makassar", "email": "klinik.pratamamandiri@gmail.com", "website_url": "https://pratama-mandiri.com"},
    {"name": "Klinik Utama Anak Pintar Indonesia", "city": "Jakarta Timur", "email": "klinikapin@gmail.com", "website_url": "https://dokterapin.net"},
    {"name": "JB Dental Clinic", "city": "Bekasi", "email": "jbdentalortho@gmail.com", "website_url": "https://jb-dental.com"},
    {"name": "Klinik Utama Medika Antapani", "city": "Bandung", "email": "pbkmmedikaantapani@gmail.com", "website_url": "https://medikaantapani.co.id"},
    # Batch 3 (Jambi, Palembang, Balikpapan, Samarinda, Banjarmasin, Pontianak, Solo, Cirebon, Tasikmalaya)
    {"name": "Klinik Pratama Happy", "city": "Jambi", "email": "klinik.pratama.happy@gmail.com", "website_url": ""},
    {"name": "Klinik Utama Clevia", "city": "Palembang", "email": "klinikutamaclevia@gmail.com", "website_url": "https://klinikclevia.com"},
    {"name": "Klinik Korpri Balikpapan", "city": "Balikpapan", "email": "klinik.korpribpn@gmail.com", "website_url": ""},
    {"name": "MySkinlab Balikpapan", "city": "Balikpapan", "email": "myskinlab.id@gmail.com", "website_url": "https://myskinlab.id"},
    {"name": "Ethereal Medical Clinic", "city": "Balikpapan", "email": "etherealmedicalclinc@gmail.com", "website_url": ""},
    {"name": "Klinik Kumala", "city": "Samarinda", "email": "klinikkumala@gmail.com", "website_url": "https://klinikkumala.com"},
    {"name": "VERYWELL Dental Clinic", "city": "Samarinda", "email": "verywelldentalcare@gmail.com", "website_url": "https://verywelldentalclinic.my.id"},
    {"name": "Klinik Amanda Banjarmasin", "city": "Banjarmasin", "email": "klinikamandabjm@gmail.com", "website_url": ""},
    {"name": "Laboratorium Klinik Asy-Syaafi", "city": "Banjarmasin", "email": "asysyaafi.medical@gmail.com", "website_url": "https://asy-syaafi.id"},
    {"name": "Laboratorium Klinik dr. Tony", "city": "Banjarmasin", "email": "laboratoriumdrtony@gmail.com", "website_url": "https://labdrtony.com"},
    {"name": "Klinik Utama Aisyiyah Pontianak", "city": "Pontianak", "email": "klinik.aisyiyah.ptk@gmail.com", "website_url": ""},
    {"name": "Klinik Kitamura Pancasila", "city": "Pontianak", "email": "kitamuranew@gmail.com", "website_url": "https://klinikkitamura.co.id"},
    {"name": "Klinik Utama Senyum Sehat", "city": "Surakarta", "email": "senyumsehat.clinic@gmail.com", "website_url": "https://kliniksenyumsehat.com"},
    {"name": "Derma9 Klinik Kecantikan", "city": "Surakarta", "email": "ptdermanine@gmail.com", "website_url": "https://klinikderma9solo.com"},
    {"name": "Ester Dental Clinic", "city": "Surakarta", "email": "esterdentalclinic@gmail.com", "website_url": "https://esterdental.com"},
    {"name": "Klinik Utama Fuji", "city": "Cirebon", "email": "klinikutamafuji@gmail.com", "website_url": "https://klinikfuji.com"},
    {"name": "Yuksehat Klinik", "city": "Tasikmalaya", "email": "yuksehat.klinik@gmail.com", "website_url": "https://yuksehatklinik.id"},
    # Batch 4 (Pekanbaru, Lampung, Batam, Jatim, Fisioterapi, Estetika, Gigi)
    {"name": "Klinik Siaga Medika", "city": "Pekanbaru", "email": "siagamedika@gmail.com", "website_url": "https://siagamedikaklinik.com"},
    {"name": "Klinik Puri Medika Lampung", "city": "Bandar Lampung", "email": "klinikpurimedika.lpg@gmail.com", "website_url": "https://purimedikabdl.com"},
    {"name": "Zio Clinic Batam", "city": "Batam", "email": "zioclinic@gmail.com", "website_url": "https://zioclinic.com"},
    {"name": "Klinik Husada Citra Medika", "city": "Batam", "email": "klinikhcm@gmail.com", "website_url": ""},
    {"name": "Klinik dr. Vitis", "city": "Kediri", "email": "drvitisklinik@gmail.com", "website_url": "https://klinikdrvitis.com"},
    {"name": "Klinik Pratama Asti", "city": "Jember", "email": "asticlinic@gmail.com", "website_url": ""},
    {"name": "Klinik Dora Medika", "city": "Sidoarjo", "email": "klinikdoramedikasidoarjo@gmail.com", "website_url": "https://klinikdoramedikasidoarjo.com"},
    {"name": "Griya Husada Sidoarjo", "city": "Sidoarjo", "email": "griyahusadasidoarjo@gmail.com", "website_url": "https://griyahusadasidoarjo.co.id"},
    {"name": "Klinik Utama Prima Insani", "city": "Pasuruan", "email": "klinikprimainsani@gmail.com", "website_url": "https://klinikprimainsani.com"},
    {"name": "Lamina Rehab", "city": "Jakarta Selatan", "email": "marketingklinik@gmail.com", "website_url": "https://laminarehab.com"},
    {"name": "Vlife Medical", "city": "Jakarta", "email": "info.vlifemedical@gmail.com", "website_url": "https://vlifemedical.com"},
    {"name": "PhysioGen Bintaro", "city": "Tangerang Selatan", "email": "physiogen.id@gmail.com", "website_url": "https://physiogen.id"},
    {"name": "Bandung Therapy & Rehabilitasi Center", "city": "Bandung", "email": "theraphydanrehabcenter@gmail.com", "website_url": "https://fisioterapibtrc-bandung.com"},
    {"name": "Bintang Physio", "city": "Bandung", "email": "bintangphysioid@gmail.com", "website_url": "https://bintangphysio.com"},
    {"name": "Griya Fisioterapi Center", "city": "Semarang", "email": "halogriyafisioterapi@gmail.com", "website_url": "https://griyafisioterapicentersmg.com"},
    {"name": "Galleria Rin Dermatology", "city": "Jakarta Selatan", "email": "ksadermagroup@gmail.com", "website_url": "https://galleriarinskin.com"},
    {"name": "The Clinic Beautylosophy", "city": "Jakarta", "email": "theclinic.id@gmail.com", "website_url": "https://theclinicindonesia.com"},
    {"name": "Teta Aesthetic Clinic", "city": "Jakarta Selatan", "email": "tetaclinic10c@gmail.com", "website_url": "https://tetaclinic.id"},
    {"name": "Beauty+ Clinic", "city": "Jakarta Utara", "email": "dr.beautyplus@gmail.com", "website_url": "https://beautyplusclinic.com"},
    {"name": "JWC Clinic", "city": "Jakarta Selatan", "email": "jwcrelation@gmail.com", "website_url": "https://jwcclinic.com"},
    {"name": "Surabaya Acne Institute", "city": "Surabaya", "email": "acneinstituteid@gmail.com", "website_url": "https://acneinstitute.id"},
    {"name": "Michelle Beauty Care", "city": "Surabaya", "email": "michelleskincc@gmail.com", "website_url": "https://michelleclinic.com"},
    {"name": "Drialogy House of Beauty", "city": "Surabaya", "email": "drialogyofficial@gmail.com", "website_url": "https://drialogy.com"},
    {"name": "Melval Labskin", "city": "Jakarta Barat", "email": "melvallabskin.abgorup@gmail.com", "website_url": "https://melvallabskin.org"},
    {"name": "Qiandra Aesthetic Clinic", "city": "Jakarta Timur", "email": "qiandraclinic@gmail.com", "website_url": "https://qiandraclinic.com"},
    {"name": "Dentalogy Surabaya", "city": "Surabaya", "email": "dentalogy.id.sub@gmail.com", "website_url": "https://dentalogy.id"},
    {"name": "Indental Clinic", "city": "Surabaya", "email": "hello.indental@gmail.com", "website_url": "https://indentalclinic.net"},
    {"name": "Maximilian Dental Center", "city": "Surabaya", "email": "maximiliandental@gmail.com", "website_url": "https://maximiliandental.com"},
    {"name": "PP Dental Solution", "city": "Surabaya", "email": "ppdentalsolution@gmail.com", "website_url": "https://ppdentalsolution.com"},
    {"name": "ConfiDental Malang", "city": "Malang", "email": "confidentalsiguragura@gmail.com", "website_url": "https://confidental.id"},
    {"name": "Medikids Malang", "city": "Malang", "email": "medikidsmalang@gmail.com", "website_url": "https://mhdc.co.id"},
    {"name": "Tooth Arts Malang", "city": "Malang", "email": "artstooth@gmail.com", "website_url": "https://toothartsdoktergigi.com"},
    {"name": "Dentist Room Malang", "city": "Malang", "email": "dentistroommalang@gmail.com", "website_url": "https://dentistroommalang.com"},
    {"name": "Chroma Dental Station", "city": "Malang", "email": "chromadentalstation@gmail.com", "website_url": "https://chromadentalstation.com"},
    {"name": "New Smile Dental Semarang", "city": "Semarang", "email": "newsmiledentalcentersmg@gmail.com", "website_url": "https://newsmiledentalsemarang.id"},
    {"name": "Aesthetic Dental Clinic Semarang", "city": "Semarang", "email": "aestheticdentalclinicsemarang@gmail.com", "website_url": "https://aestheticdentalclinicsemarang.com"},
    {"name": "Quality Dental Care Semarang", "city": "Semarang", "email": "carequalitydental@gmail.com", "website_url": "https://qualitydentalcaresmg.com"},
    {"name": "Nana Dental Care", "city": "Semarang", "email": "dentalcare.nana@gmail.com", "website_url": "https://nanadentalcare.com"},
    {"name": "Klinik Pratama Millenium", "city": "Medan", "email": "klinikmillenium.74@gmail.com", "website_url": "https://klinikmillenium.id"},
    {"name": "Sunatcare", "city": "Indonesia", "email": "sunatcareindonesia@gmail.com", "website_url": "https://sunatcare.com"},
    {"name": "DnA Sunat Center", "city": "Bekasi", "email": "dnasunatcenter@gmail.com", "website_url": "https://dnasunatcenter.id"},
    {"name": "Rumah Sunat Jogja", "city": "Yogyakarta", "email": "rumahsunatjogja@gmail.com", "website_url": "https://rumahsunatjogja.com"},
    {"name": "GrowingKids", "city": "Jakarta", "email": "klinikgrowingkids@gmail.com", "website_url": "https://growingkids.id"},
    {"name": "Klinik MyKidz", "city": "Tangerang Selatan", "email": "klinikmykidz@gmail.com", "website_url": "https://mykidz.clinic"},
    {"name": "Sensory Land Kids", "city": "Jakarta Timur", "email": "kinantikrisanda@gmail.com", "website_url": "https://sensoryland-kids.com"},
    {"name": "VIJI Clinic", "city": "Jakarta Utara", "email": "vijiclinic@gmail.com", "website_url": "https://vijiclinic.com"},
    {"name": "BeeGenius", "city": "Tangerang", "email": "beegeniustumbuhkembang@gmail.com", "website_url": "https://beegenius.id"},
    {"name": "Klinik Utama Mata Saruni", "city": "Pandeglang", "email": "adm.saruni@gmail.com", "website_url": "https://klinikmatasaruni.id"},
    {"name": "Klinik Mata KMU", "city": "Jawa Timur", "email": "hrd.klinikmatakmu@gmail.com", "website_url": "https://kmu.id"},
    {"name": "Klinik Mata Sanggau Permai", "city": "Sanggau", "email": "klinikmatasanggaupermai@gmail.com", "website_url": ""},
    {"name": "Bali Family Dental Care", "city": "Denpasar", "email": "halo.bfdc@gmail.com", "website_url": "https://balifamilydentalcare.com"},
    {"name": "Makassar Dental Care", "city": "Makassar", "email": "makassardentalcare@gmail.com", "website_url": "https://makassardentalcare.com"},
    {"name": "Seuri Dental Specialist", "city": "Bogor", "email": "seuridental@gmail.com", "website_url": "https://seuri.id"},
    {"name": "Sakura Dental Bali", "city": "Denpasar", "email": "dentist@sakuradentalbali.com", "website_url": "https://sakuradentalbali.com"},
    {"name": "Kehamilan Sehat", "city": "Jabodetabek", "email": "kehamilansehat@gmail.com", "website_url": "https://kehamilansehat.com"},
    {"name": "Klinik BumilQ", "city": "Tangerang Selatan", "email": "bumilq.klinik@gmail.com", "website_url": "https://bumilqklinik.com"},
    {"name": "Klinik Dr. Ranny", "city": "Tangerang Selatan", "email": "kdrranny@gmail.com", "website_url": "https://klinik-drranny.com"},
    {"name": "Klinik Pratama Makmur Jaya", "city": "Tangerang Selatan", "email": "kmjkampungutan@gmail.com", "website_url": "https://klinikmakmurjaya.com"},
    {"name": "Klinik Razzaaq", "city": "Tangerang Selatan", "email": "klinikrazzaaq@gmail.com", "website_url": ""},
    {"name": "Klinik Pratama Fisiocare", "city": "Purwokerto", "email": "fisiocarebabypwt@gmail.com", "website_url": "https://fisiocare-purwokerto.com"},
    {"name": "Klinik Naja Shafana", "city": "Purwokerto", "email": "klinik.najashafana@gmail.com", "website_url": "https://klinik-naja.my.id"},
    {"name": "Klinik Pratama Ananda Sehati", "city": "Purwokerto", "email": "klinikanandasehati@gmail.com", "website_url": ""},
    {"name": "Klinik Pratama Ikhtiar Sehat", "city": "Tegal", "email": "klinikikhtiarsehat@gmail.com", "website_url": ""},
    {"name": "Klinik Pratama SAMID", "city": "Balikpapan", "email": "klinikpratamasamid@gmail.com", "website_url": ""},
    {"name": "Klinik Pratama Al-Mujahidin", "city": "Balikpapan", "email": "pkubpn2@gmail.com", "website_url": ""},
    {"name": "Therapeutic Aesthetics", "city": "Balikpapan", "email": "ta.klinik@gmail.com", "website_url": ""},
    {"name": "Klinik Utama Sakti Medika", "city": "Jakarta Selatan", "email": "klinikutamasaktimedika@gmail.com", "website_url": ""},
    {"name": "Klinik Utama Halmahera Medika", "city": "Bandung", "email": "halmahera.medika@gmail.com", "website_url": "https://halmaheramedika.com"},
    {"name": "Klinik Utama Surapati", "city": "Bandung", "email": "klinikutamasurapati@gmail.com", "website_url": "https://klinikutamasurapati.com"},
    {"name": "Klinik Utama Tanaya", "city": "Bandung", "email": "klinikutamatanaya@gmail.com", "website_url": "https://kliniktanaya.id"},
    {"name": "Klinik Utama Ultra Medica", "city": "Surabaya", "email": "ultramedicaho@gmail.com", "website_url": "https://ultramedica.co.id"},
    {"name": "Klinik Utama Prima Medika Surabaya", "city": "Surabaya", "email": "primamedikagroup@gmail.com", "website_url": "https://klinikprimamedika.com"},
    {"name": "Klinik Utama Saufi Khairani Dental Care", "city": "Pekanbaru", "email": "saufikhairanidentcare@gmail.com", "website_url": "https://skdc.co.id"},
    {"name": "Dental Tone", "city": "Pekanbaru", "email": "dentaltone.pku@gmail.com", "website_url": "https://dentaltone.id"},
    {"name": "MedicElle Clinic", "city": "Surabaya", "email": "cs.medicelle@gmail.com", "website_url": "https://medicelle.co.id"},
    {"name": "Klinik Altamira Palembang", "city": "Palembang", "email": "altamiraklinikutama@gmail.com", "website_url": "https://klinikaltamira.id"},
    {"name": "Yudianita Klinik", "city": "Palembang", "email": "klinikyudianita@gmail.com", "website_url": "https://yudianitaklinik.com"},
    {"name": "Klinik Medilab Batam", "city": "Batam", "email": "operational@medilab-clinic.com", "website_url": "https://medilab-clinic.com"},
    {"name": "Klinik Cahaya Mitra", "city": "Surakarta", "email": "klinikcahayamitra@gmail.com", "website_url": "https://klinikcahayamitra.com"},
    {"name": "Klinik Anak Kalitanjung", "city": "Cirebon", "email": "klinikkalitanjung@gmail.com", "website_url": ""},
    {"name": "Cirebon Eye Center", "city": "Cirebon", "email": "cireboneyecenter1@gmail.com", "website_url": "https://cireboneyecenter.com"},
    {"name": "Klinik Sapta Medika", "city": "Kediri", "email": "ksaptamedika@gmail.com", "website_url": "https://saptamedika.id"},
    {"name": "Klinik Fisioterapi Acesio", "city": "Indonesia", "email": "acesioterapi.indonesia@gmail.com", "website_url": "https://acesio.id"},
    {"name": "Klinik NeuroFit", "city": "Bekasi", "email": "klinikneurofit@gmail.com", "website_url": "https://neurofitclinic.com"},
    {"name": "Great Physio Center", "city": "Bogor", "email": "greatphysio.office@gmail.com", "website_url": "https://greatphysio.id"},
    {"name": "Elevate Physiotherapy", "city": "Bandung", "email": "elevatephysiotherapyindonesia@gmail.com", "website_url": "https://elevatefisioterapi.com"},
    {"name": "Bandung Pain Rehab Center", "city": "Bandung", "email": "bandungpainrehabcenter@gmail.com", "website_url": "https://bandungpainrehab.center"},
    {"name": "Bisa Gerak by Klinik Sehat+", "city": "Jakarta Barat", "email": "bebasgerak25@gmail.com", "website_url": "https://bisagerak.com"},
    {"name": "Klinik Kita Depok", "city": "Depok", "email": "klinikita2017@gmail.com", "website_url": "https://klinikkitadepok.com"},
    {"name": "Klinik & Apotek Irish Medika", "city": "Makassar", "email": "irishmedika@gmail.com", "website_url": "https://irishmedika.com"},
    {"name": "Klinik Utama Palu Medical Center", "city": "Palu", "email": "klinikpalumedicalcenter@gmail.com", "website_url": ""},
    {"name": "Wahyu Medika Clinic", "city": "Gianyar", "email": "wahyumedikaklinik@gmail.com", "website_url": "https://wahyumedika.com"},
    {"name": "Puri Medical Clinic", "city": "Badung", "email": "purimedbali@gmail.com", "website_url": "https://purimedicalbali.com"},
    {"name": "Klinik Pratama Irba", "city": "Jimbaran", "email": "klinikirba@gmail.com", "website_url": "https://klinikirba.com"},
    {"name": "Niki Diagnostic Center", "city": "Denpasar", "email": "nikidiagnosticcenter@gmail.com", "website_url": ""},
    {"name": "Anugerah Ibu Mataram", "city": "Mataram", "email": "anugerahibu.mataram@gmail.com", "website_url": ""},
    {"name": "Klinik Mitra Keluarga Mataram", "city": "Mataram", "email": "klinikmitrakeluarga54@gmail.com", "website_url": ""},
    {"name": "Klinik Pratama Umi Wijaya", "city": "Magelang", "email": "klinikumiwijaya@gmail.com", "website_url": "https://klinikumiwijaya.com"},
    {"name": "Klinik Sano Gracia", "city": "Magelang", "email": "kliniksanogracia@gmail.com", "website_url": "https://sanogracia.com"},
    {"name": "Klinik KJP Fajar", "city": "Magelang", "email": "kjp.mc.depok@gmail.com", "website_url": "https://kjp.web.id"},
    {"name": "Sehat Mulia Health Care", "city": "Magelang", "email": "sehatmulia.healthcare@gmail.com", "website_url": "https://sehatmulia.id"},
    {"name": "Klinik 24 Jam Aura Medika", "city": "Salatiga", "email": "sovieharyanti.dkk@gmail.com", "website_url": ""},
    {"name": "Griya Hayati", "city": "Madiun", "email": "hayatiklinik@gmail.com", "website_url": "https://hayatiklinik.com"},
    {"name": "9C Orthodontics", "city": "Banyuwangi", "email": "orthodontics9c.management@gmail.com", "website_url": "https://9corthodontics.com"},
    {"name": "Omah Gigi Sehat", "city": "Banyuwangi", "email": "omahgigisehat@gmail.com", "website_url": "https://omahgigisehat.com"},
    {"name": "Klinik Karawang Perdana Husada", "city": "Karawang", "email": "klinikkarawangperdanahusada@gmail.com", "website_url": "https://klinikkph.id"},
    {"name": "Klinik Prostasia", "city": "Sukabumi", "email": "borobudurklinik@gmail.com", "website_url": "https://prostasia.id"},
    {"name": "Klinik Samaria Sehat Sejahtera", "city": "Cikarang", "email": "samaria.sesa@gmail.com", "website_url": "https://kliniksamariasesa.id"},
    {"name": "Klinik Cemara PKBI Padang", "city": "Padang", "email": "cemarapkbiklinik@gmail.com", "website_url": ""},
    {"name": "Klinik Sabbihisma", "city": "Padang", "email": "sabbihismaperguruan@gmail.com", "website_url": "https://sabbihisma.id"},
    {"name": "SEA Dental Aesthetics", "city": "Padang", "email": "seadentalaesthetics@gmail.com", "website_url": "https://seadentalaesthetics.id"},
    {"name": "Klinik Umum Pratama PKBI Aceh", "city": "Banda Aceh", "email": "pkbiaceh.nad@gmail.com", "website_url": ""},
    {"name": "Klinik Gigi Basmalah", "city": "Banda Aceh", "email": "gigi.basmallah@gmail.com", "website_url": "https://klinikgigibasmalah.com"},
    {"name": "Syaify Dental", "city": "Yogyakarta", "email": "contact.syaifydental@gmail.com", "website_url": "https://syaifydental.com"},
    {"name": "Klinik Pratama Bioin", "city": "Jakarta", "email": "klinikpratamabioin@gmail.com", "website_url": "https://klinikbioinjakarta.com"},
    {"name": "Klinik Pratama Medika Salsabila", "city": "Jakarta Selatan", "email": "kpmedikasalsabila08@gmail.com", "website_url": ""},
    {"name": "Damessa Family Dental Care", "city": "Jabodetabek", "email": "damessa.dental@gmail.com", "website_url": "https://damessa.id"},
    {"name": "Dokter Anggi Dental Clinic", "city": "Jakarta Selatan", "email": "hello@dokteranggi.co.id", "website_url": "https://dokteranggi.co.id"},
    {"name": "Gemilang Dental Care", "city": "Bekasi", "email": "info@gemilangdentalcare.co.id", "website_url": "https://gemilangdentalcare.co.id"},
    {"name": "Klinik Pratama Adimulia", "city": "Bandung", "email": "klinikpratamaadimulia@gmail.com", "website_url": "https://klinikpratamaadimulia.my.id"},
    {"name": "Klinik Pratama My Dental & Medical", "city": "Bandung", "email": "medicalmydental@gmail.com", "website_url": "https://mydentalclinicbandung.com"},
    {"name": "Klinik Pratama Al Ma'soem Putri Mandiri", "city": "Sumedang", "email": "klinikputrimandiri@gmail.com", "website_url": "https://almasoemputrimandiri.id"},
    {"name": "Klinik Pratama TIIN Holistic Care", "city": "Subang", "email": "tiinholisticcare@gmail.com", "website_url": "https://tiinholisticcare.com"},
    {"name": "Klinik Utama Berkah", "city": "Luwu", "email": "klinikutamaberkah@gmail.com", "website_url": "https://klinikutamaberkah.com"},
    {"name": "Jakarta Aesthetic Clinic", "city": "Jakarta", "email": "info@jakartaaestheticclinic.co.id", "website_url": "https://jakartaaestheticclinic.co.id"},
    {"name": "ASKIN Aesthetic Clinic", "city": "Jakarta", "email": "askinclinicgroup@gmail.com", "website_url": "https://askinklinik.com"},
    {"name": "Klinik Hatiku", "city": "Jakarta Barat", "email": "hatikuklinik@gmail.com", "website_url": "https://hatikutumbuhkembanganak.com"},
    {"name": "Klinik Utama Permata Semarang", "city": "Semarang", "email": "medpermata@gmail.com", "website_url": ""},
    {"name": "Klinik Utama Satria Meditama", "city": "Semarang", "email": "satria.meditama@gmail.com", "website_url": "https://kliniksatriameditama.com"},
    {"name": "Klinik Utama Medisindo", "city": "Kudus", "email": "pendaftaranmedisindo@gmail.com", "website_url": "https://medisindo.com"},
    {"name": "Klinik Utama Dharmahusada Premier", "city": "Surabaya", "email": "klinik.dharmahusadapremier@gmail.com", "website_url": "https://dhpclinic.id"},
    {"name": "Klinik Utama Optima", "city": "Surabaya", "email": "klinikutamaoptima@gmail.com", "website_url": "https://klinikoptima.id"},
    {"name": "Klinik Utama Dialisa", "city": "Surabaya", "email": "klinikutama.dialisa@gmail.com", "website_url": ""},
    {"name": "Klinik Pratama Widya Mandiri", "city": "Surabaya", "email": "kp.widyamandiri@gmail.com", "website_url": "https://widyamandiri.com"},
    {"name": "Klinik Pratama Endang Widayat", "city": "Sidoarjo", "email": "klinikbersalinsidoarjo@gmail.com", "website_url": ""},
    {"name": "Klinik Dua Empat", "city": "Tangerang Selatan", "email": "klinikduaempat24@gmail.com", "website_url": "https://klinikduaempat.com"},
    {"name": "Klinik Drg. Pingkan", "city": "Tangerang Selatan", "email": "klinikpingkan@gmail.com", "website_url": ""},
    {"name": "ME Clinic Aesthetic Surgery", "city": "Tangerang Selatan", "email": "meclinicaestheticsurgery@gmail.com", "website_url": "https://meclinicsurgery.com"},
    {"name": "Klinik Wishan Medika", "city": "Tangerang Selatan", "email": "wishanmedika@gmail.com", "website_url": "https://wishanhealth.com"},
    {"name": "Sasa Derm Secrets Clinic", "city": "Tangerang Selatan", "email": "sasadermclinic@gmail.com", "website_url": "https://sasadermsecrets.com"},
    {"name": "Klinik Vaksinasi Raisha Yogyakarta", "city": "Yogyakarta", "email": "kvraisha@gmail.com", "website_url": "https://klinikraisha.com"},
    {"name": "Laboratorium Klinik Gatot Subroto", "city": "Medan", "email": "gatsumedan16@gmail.com", "website_url": "https://labgatotsubroto.co.id"},
    {"name": "Klinik Setia Budi", "city": "Medan", "email": "kliniksetiabudi1@gmail.com", "website_url": "https://kliniksetiabudi.com"},
    {"name": "Kanaka Medical Centre", "city": "Medan", "email": "pt.kanakamedicalcentre@gmail.com", "website_url": "https://kanakamedicalcentre.com"},
    {"name": "Klinik Utama Pramita Medan", "city": "Medan", "email": "pramitadipo@gmail.com", "website_url": ""},
    {"name": "Klinik Cahaya Sehat", "city": "Bandar Lampung", "email": "klinikcahayasehatpratama@gmail.com", "website_url": "https://klinikcahayasehat.com"},
    {"name": "Klinik Pelangi Hati", "city": "Bandar Lampung", "email": "klinikpelangihati@gmail.com", "website_url": ""},
    {"name": "Klinik Bunda Kartini Premiere", "city": "Bandar Lampung", "email": "premiere.bundakartini@gmail.com", "website_url": "https://klinikbundakartinipremiere.com"},
    {"name": "Klinik Teluk Sehat Medika", "city": "Bandar Lampung", "email": "teluksehatmedika@gmail.com", "website_url": ""},
    {"name": "Klinik Opina", "city": "Palembang", "email": "klinikopinapalembang@gmail.com", "website_url": "https://klinikopinapalembang.com"},
    {"name": "Klinik Alisah", "city": "Palembang", "email": "klinikalisah@gmail.com", "website_url": "https://klinikalisah.net"},
    {"name": "Klinik Ratulangi Medical Centre", "city": "Makassar", "email": "rmc.mks@gmail.com", "website_url": ""},
    {"name": "GiGi Aesthetic Dental Family", "city": "Surabaya", "email": "es301184@gmail.com", "website_url": ""},
    {"name": "Derma Esthetic Centre", "city": "Surabaya", "email": "decklinik@gmail.com", "website_url": ""},
    {"name": "SuperSkin Lakarsantri", "city": "Surabaya", "email": "tasyalakbar22@gmail.com", "website_url": ""},
    {"name": "Klinik Pratama Yemima", "city": "Jakarta Selatan", "email": "yemima.klinik@gmail.com", "website_url": ""},
    {"name": "Klinik Pratama Sahira", "city": "Jakarta Pusat", "email": "kliniksahira24jam@gmail.com", "website_url": ""},
    {"name": "Klinik Gigi Synergy", "city": "Jakarta Barat", "email": "klinikgigisynergy@gmail.com", "website_url": "https://klinikgigisynergy.com"},
    {"name": "Dental 21", "city": "Jakarta Utara", "email": "dental.twentyone@gmail.com", "website_url": "https://dental21clinic.com"},
    {"name": "White Jasmine Clinic", "city": "Jakarta Selatan", "email": "klinikwhitejasmine@gmail.com", "website_url": "https://whitejasmineclinic.com"},
    {"name": "Sunny Clinic", "city": "Jakarta Barat", "email": "sunnyclinic.id@gmail.com", "website_url": "https://sunnyclinics.com"},
    {"name": "Klinik Utama Hasna Medika Malang", "city": "Malang", "email": "marketinghasnamalang@gmail.com", "website_url": "https://hasnamedikamalang.com"},
    {"name": "Klinik Utama Benecia", "city": "Semarang", "email": "klinikbenecia1@gmail.com", "website_url": "https://klinikutamabenecia.com"},
    {"name": "Klinik Utama Tiara Bunda", "city": "Tanjungpinang", "email": "tiarabundaklinik22@gmail.com", "website_url": "https://klinikutamatiarabunda.com"},
    {"name": "Veny Mulyani & Partners Clinic", "city": "Semarang", "email": "venymulyaniandpartnersklinik@gmail.com", "website_url": ""},
    {"name": "Klinik Ismail Medika", "city": "Depok", "email": "managementklinikismailmedika@gmail.com", "website_url": "https://klinikismailmedika.com"},
    {"name": "Klinik 24 Jam Grand Medika Depok", "city": "Depok", "email": "grandmedikadepok@gmail.com", "website_url": ""},
    {"name": "Klinik Gigi Teman Dental", "city": "Jabodetabek", "email": "temandental@gmail.com", "website_url": "https://temandental.co.id"},
    {"name": "Omnident Bali", "city": "Denpasar", "email": "omnidentbali@gmail.com", "website_url": "https://omnidentbali.com"},
    {"name": "Dentioz Bali", "city": "Denpasar", "email": "dentioz.dental@gmail.com", "website_url": "https://dentiozbali.com"},
    {"name": "MYD Dental Clinic", "city": "Denpasar", "email": "myddentalimplant@gmail.com", "website_url": "https://myddentalclinicbali.com"},
    {"name": "Al Fatih Sunat Center", "city": "Indonesia", "email": "alfatihsunatcenter@gmail.com", "website_url": "https://alfatihsunatcenter.com"},
    {"name": "Klinik Pratama Harapan Sehat Jember", "city": "Jember", "email": "klinikharapasehatjember@gmail.com", "website_url": ""},
    {"name": "Klinik Pratama Sahaduta", "city": "Jember", "email": "sahaduta@gmail.com", "website_url": "https://kliniksahaduta.com"},
    {"name": "Astrid Harianto Dermatology Clinic", "city": "Kendari", "email": "ahdkendari@gmail.com", "website_url": "https://astridhariantodermatology.com"},
    {"name": "Labirin Children Center", "city": "Kendari", "email": "labirinautsmc@gmail.com", "website_url": "https://labirinchildrencenter.com"},
    {"name": "Bright Star Of Child", "city": "Kendari", "email": "brightstarofchild1221@gmail.com", "website_url": "https://brightchild.id"},
    {"name": "Klinik Gigi DDC Gorontalo", "city": "Gorontalo", "email": "irwandelyfarma@gmail.com", "website_url": ""},
    {"name": "Klinik Bertha Medika Anyer", "city": "Serang", "email": "klinikberthamedika24@gmail.com", "website_url": ""},
    {"name": "Silvia Skin Clinic", "city": "Indonesia", "email": "silviaaclinik@gmail.com", "website_url": ""},
    {"name": "Klinik Pratama Kalisuren Medika", "city": "Bogor", "email": "kmcklinikpratama@gmail.com", "website_url": ""},
    {"name": "Klinik Esther PKBI Sulawesi Utara", "city": "Manado", "email": "pkbidaerahsulut@gmail.com", "website_url": ""},
    {"name": "Klinik Pratama UES Medika Pekanbaru", "city": "Pekanbaru", "email": "pt.ueshealthindonesia@gmail.com", "website_url": ""},
    {"name": "MK Skin Clinic", "city": "Bali", "email": "info.mkskinclinic@gmail.com", "website_url": "https://mkskinclinic.co.id"},
    {"name": "Klinik Khitan Modern SunatQu BMK", "city": "Bandung", "email": "dr.abuhana@gmail.com", "website_url": ""},
    {"name": "Klinik SA Medika Karawaci", "city": "Tangerang", "email": "samedika.karawaci@gmail.com", "website_url": "https://samedika.com"},
    {"name": "Klinik Wijaya Medical Center", "city": "Bekasi", "email": "klinik.wijayamc@gmail.com", "website_url": "https://klinikwmc.com"},
    {"name": "White Clinic Surabaya", "city": "Surabaya", "email": "whiteclinic49@gmail.com", "website_url": ""},
    {"name": "Klinik Indosehat 2003 Surabaya", "city": "Surabaya", "email": "is2003.sidorame@gmail.com", "website_url": "https://indosehat2003.id"},
    {"name": "Klinik 24 Jam Losari Medika", "city": "Malang", "email": "nurumiaditamamedika@gmail.com", "website_url": ""},
    {"name": "Klinik Pratama Sahabat Bunda", "city": "Cirebon", "email": "klinikpratamasahabatbunda@gmail.com", "website_url": "https://kliniksahabatbunda.com"},
    {"name": "Klinik Pratama Az-Zahra Cirebon", "city": "Cirebon", "email": "klinik.pratama.az.zahra@gmail.com", "website_url": ""},
    {"name": "Klinik Ceria Cirebon", "city": "Cirebon", "email": "halo.klinikceria@gmail.com", "website_url": "https://klinikceria.com"},
    {"name": "Klinik Pratama Kamulyan", "city": "Tasikmalaya", "email": "klinikpratamakamulyan@gmail.com", "website_url": "https://klinikkamulyan.com"},
    {"name": "Klinik Pratama Assalam", "city": "Karawang", "email": "assalam2003@gmail.com", "website_url": ""},
    {"name": "Klinik Medikatalagabodas", "city": "Garut", "email": "medikatalagabodasklinik@gmail.com", "website_url": ""},
    {"name": "Klinik Zen Jogja", "city": "Yogyakarta", "email": "klinikzenjogja@gmail.com", "website_url": "https://klinikzenjogja.com"},
    {"name": "Anugerah Ibu Yogyakarta", "city": "Yogyakarta", "email": "anugerahibu.jogja@gmail.com", "website_url": ""},
    {"name": "DVX Medical Surabaya", "city": "Surabaya", "email": "dvxmedical@gmail.com", "website_url": "https://dvxmedical.com"},
    {"name": "D'VELVET Aesthetic Clinic", "city": "Surabaya", "email": "dvelvetclinic@gmail.com", "website_url": "https://dvelvetclinic.com"},
    {"name": "Klinik Griya Bunda", "city": "Bandung", "email": "klinikgriyabunda@gmail.com", "website_url": "https://klinikgriyabunda.com"},
    {"name": "Klinik Pratama Padjadjaran Kiara Husada", "city": "Bandung", "email": "kjp.kiarahusada@gmail.com", "website_url": "https://klinikjejaringpadjadjaran.com"},
    {"name": "Klinik Utama Bayi Jenius", "city": "Semarang", "email": "klinikutamabayijenius@gmail.com", "website_url": "https://bayijenius.com"},
    {"name": "Klinik Yudamedika Semarang", "city": "Semarang", "email": "klinikyudamedika01@gmail.com", "website_url": "https://klinikyudamedika.com"},
    {"name": "Lucent Clinic Semarang", "city": "Semarang", "email": "lucentclinicid@gmail.com", "website_url": "https://lucentclinic.id"},
    {"name": "Smile Medical Centre Bali", "city": "Denpasar", "email": "smcklinik@gmail.com", "website_url": "https://smcbali.com"},
    {"name": "Klinik Dharma Sidhi", "city": "Denpasar", "email": "fo.klinikdharmasidhi@gmail.com", "website_url": ""},
    {"name": "Instaskin Bali", "city": "Denpasar", "email": "instaskinanugrahsemesta@gmail.com", "website_url": "https://instaskinbali.com"},
    {"name": "Eswen Medica Clinic", "city": "Denpasar", "email": "eswenmedica@gmail.com", "website_url": "https://eswenmedica.id"},
    {"name": "Klinik Kecantikan Dervelo", "city": "Denpasar", "email": "desertprojects.id@gmail.com", "website_url": "https://desertprojects.com"},
    {"name": "Klinik Utama Bunga Emas", "city": "Denpasar", "email": "marketing.kubeofficial@gmail.com", "website_url": "https://klinikbungaemas.com"},
    {"name": "Klinik BeSt Medika", "city": "Malang", "email": "klinikbestmedika@gmail.com", "website_url": "https://bestmedika.co.id"},
    {"name": "Klinik Hari Husada", "city": "Malang", "email": "klinikharihusada@gmail.com", "website_url": ""},
    {"name": "Klinik Kuncup Ceria", "city": "Mojokerto", "email": "kuncupceria@gmail.com", "website_url": "https://kuncupceria.com"},
    {"name": "Dentamedica Care Center", "city": "Makassar", "email": "info@dentamedicacenter.com", "website_url": "https://dentamedicacenter.com"},
    {"name": "Balikpapan Dental Health Center", "city": "Balikpapan", "email": "fxsuprapto45@gmail.com", "website_url": ""},
    {"name": "Klinik Pratama Henny Dental Care", "city": "Balikpapan", "email": "dentalcarehenny2@gmail.com", "website_url": ""},
    {"name": "Klinik Mitra Diani", "city": "Jakarta Timur", "email": "mdfamilyhealthcare@gmail.com", "website_url": "https://mitradiani.co.id"},
    {"name": "Yayasan Kusuma Buana", "city": "Jakarta Selatan", "email": "ykb.jakarta@gmail.com", "website_url": "https://kusumabuana.or.id"},
    {"name": "Aufar Clinic", "city": "Palembang", "email": "aufarclinic@gmail.com", "website_url": "https://akupunturpalembang.com"},
    {"name": "Klinik Kosasih", "city": "Bandar Lampung", "email": "marketingkosasih@gmail.com", "website_url": ""},
    {"name": "Klinik Nurhidayah", "city": "Lampung Selatan", "email": "umiido795@gmail.com", "website_url": "https://kliniknurhidayah.com"},
    {"name": "Klinik Mediplus", "city": "Batam", "email": "mediplus.globalmandiri@gmail.com", "website_url": ""},
    {"name": "Grand Medica Clinic Balikpapan", "city": "Balikpapan", "email": "grandmedica@gmail.com", "website_url": "https://grandmedica.co.id"},
    {"name": "ONEight Dental Care", "city": "Tangerang", "email": "oneightdentalcare@gmail.com", "website_url": "https://oneightdentalcare.com"},
    {"name": "Wasir Core by Klinik Utama MMC", "city": "Bekasi", "email": "info.wasircore@gmail.com", "website_url": "https://klinikwasirmmc.com"},
    {"name": "Klinik Graha Medika Cilodong", "city": "Depok", "email": "klinikgrahamedikacilodong@gmail.com", "website_url": ""},
    {"name": "Klinik Medika Cisalak", "city": "Depok", "email": "klinikmedikacisalak@gmail.com", "website_url": ""},
    {"name": "Klinik Utama Pandawa", "city": "Jakarta Pusat", "email": "pandawaklinik@gmail.com", "website_url": "https://klinikutamapandawa.id"},
    {"name": "Jesslyn Medical Center", "city": "Jakarta Barat", "email": "jesslynmsc@gmail.com", "website_url": "https://jesslynmedicalcenter.co.id"},
    {"name": "Arirang Dental Clinic", "city": "Jakarta Selatan", "email": "arirangkim1@gmail.com", "website_url": "https://arirangdentalclinic.com"},
    {"name": "MyDentismile Dental Clinic", "city": "Jakarta Selatan", "email": "mydentismile@gmail.com", "website_url": "https://mydentismile.com"},
    {"name": "Klinik Gigi Muslimedika", "city": "Jakarta Selatan", "email": "muslimedika.healthcare@gmail.com", "website_url": "https://muslimedika.com"},
    {"name": "Tooth Signature", "city": "Jakarta Utara", "email": "toothsignature@gmail.com", "website_url": "https://toothsignature.com"},
    {"name": "Primavita Clinic", "city": "Jakarta Selatan", "email": "primavitaclinic@gmail.com", "website_url": ""},
    {"name": "Klinik Dr. Popy Istianti", "city": "Tangerang Selatan", "email": "klinikdrpopy@gmail.com", "website_url": "https://klinikdrpopy.com"},
    {"name": "Klinik Ganesha", "city": "Maluku Utara", "email": "klinikganesha30@gmail.com", "website_url": "https://klinikganesha.com"},
    {"name": "Klinik Ibu dan Anak Bebe Bubu", "city": "Indonesia", "email": "klinikbebebubu@gmail.com", "website_url": "https://klinikbebebubu.id"},
    {"name": "Tembuni Birth Center", "city": "Jakarta", "email": "lahirditembuni@gmail.com", "website_url": "https://tembuni.com"},
    {"name": "Indonesia Clinic & Dental", "city": "Jakarta Barat", "email": "indonesiaclinicanddental@gmail.com", "website_url": "https://indonesiaclinicanddental.com"},
    {"name": "Bioesthetic Dental Care", "city": "Jakarta Barat", "email": "bioestheticdental@gmail.com", "website_url": "https://bioesthetic-dental.com"},
    {"name": "Rina Dental Clinic", "city": "Karawang", "email": "dentalclinic.rina@gmail.com", "website_url": "https://rinadentalclinic.com"},
    {"name": "Klinik Utama Doi 79 Bantayan", "city": "Indonesia", "email": "klinikdoi79@gmail.com", "website_url": "https://klinikdoi.com"},
    {"name": "WiiDentist", "city": "Sidoarjo", "email": "drg.agam@gmail.com", "website_url": "https://gigiku.com"},
    {"name": "Laboratorium & Klinik Larissa", "city": "Surabaya", "email": "lablarissasby@gmail.com", "website_url": "https://labkliniklarissa.com"},
    {"name": "Klinik Hutama Medika", "city": "Semarang", "email": "hutamamedika@gmail.com", "website_url": ""},
    {"name": "Klinik Esensia", "city": "Semarang", "email": "cs.esensia@gmail.com", "website_url": "https://esensia.co.id"},
    {"name": "MEND.Wellness", "city": "Yogyakarta", "email": "mend.wellness.mw@gmail.com", "website_url": "https://mendwellness.id"},
    {"name": "Qta Dental Clinic", "city": "Solo", "email": "klinikgigi.qta@gmail.com", "website_url": "https://qtadentalclinic.com"},
    {"name": "Klinik Inggit Medical Centre", "city": "Makassar", "email": "imcmakassar@gmail.com", "website_url": "https://inggitmedicalcentre.com"},
    {"name": "Klinik Moist Care", "city": "Bogor", "email": "klinikmoist@gmail.com", "website_url": "https://klinikmoist.com"},
    {"name": "Jasmine MQ Medika", "city": "Bandung", "email": "jasminepromkes@gmail.com", "website_url": "https://jasminemqmedika.com"},
    {"name": "Famust Clinic", "city": "Jakarta Utara", "email": "pt.poniman2020@gmail.com", "website_url": ""},
    {"name": "Orange Dental House", "city": "Jakarta", "email": "orangedentalhouse@gmail.com", "website_url": "https://orangedentalhouse.com"},
    {"name": "Pro Dental", "city": "Indonesia", "email": "dutagaladentista@gmail.com", "website_url": "https://prodental.co.id"},
    {"name": "Opal Dental Indonesia", "city": "Indonesia", "email": "dentalopal@gmail.com", "website_url": "https://opaldentalindonesia.com"},
    {"name": "Jagoan Khitan", "city": "Cirebon", "email": "jagoankhitan@gmail.com", "website_url": "https://jagoankhitan.com"},
    {"name": "Rumah Sunat SMM", "city": "Palembang", "email": "saptamargamedika@gmail.com", "website_url": ""},
    {"name": "SamMarie Clinic Bassura", "city": "Jakarta Timur", "email": "sammarie.basura@gmail.com", "website_url": "https://sammarie-clinic.com"},
    {"name": "Assa'adah Medical Centre", "city": "Jakarta Selatan", "email": "klinikutama.assadahmedical@gmail.com", "website_url": "https://assaadah.com"},
    {"name": "Klinik Yuliarpan Medika", "city": "Bekasi", "email": "klinikym@gmail.com", "website_url": "https://klinikym.com"},
    {"name": "Klinik Medikasari", "city": "Bogor", "email": "klinikmedikasari24jam@gmail.com", "website_url": ""},
    {"name": "Sofine Dental Care", "city": "Jakarta", "email": "sofinecitragemilang@gmail.com", "website_url": "https://sofineclinic.com"},
    {"name": "Qeza Aesthetic Clinic", "city": "Indonesia", "email": "cs@qezaclinic.site", "website_url": "https://qezaclinic.co.id"},
    {"name": "Klinik Pratama FIA", "city": "Yogyakarta", "email": "klinikfia@gmail.com", "website_url": ""},
    {"name": "Amalia Medical Center", "city": "Jakarta Timur", "email": "ask@amaliamedicalcenter.com", "website_url": ""},
    {"name": "Klinik Rumah Vaksinasi", "city": "Jakarta Timur", "email": "rumahvaksinasi@gmail.com", "website_url": ""},
    {"name": "OK Dental Clinic", "city": "Jakarta Selatan", "email": "okdental02@gmail.com", "website_url": "https://okdentalclinic.com"},
    {"name": "Klinik Pratama Mutiara Pejaten", "city": "Jakarta Selatan", "email": "mutiara.klinikkeluarga@gmail.com", "website_url": ""},
    {"name": "Klinik Pratama Asri Medika Meruya", "city": "Jakarta Barat", "email": "asrimedika24@gmail.com", "website_url": ""},
    {"name": "Kemanggisan Medical Center", "city": "Jakarta Barat", "email": "klinikutama.kmc@gmail.com", "website_url": "https://klinikkmc.com"},
    {"name": "Klinik Pratama LDS", "city": "Jakarta Barat", "email": "adm.kliniklds@gmail.com", "website_url": "https://kliniklds.com"},
    {"name": "GETHealthy Clinic", "city": "Jakarta Barat", "email": "gethealthyclinic1011@gmail.com", "website_url": "https://gethealthyclinic.co.id"},
    {"name": "Klinik Pratama Patria Medika", "city": "Jakarta Timur", "email": "klinikpatriamedika@gmail.com", "website_url": ""},
    {"name": "Airis Dental Clinic", "city": "Jakarta Selatan", "email": "airisdentalclinic@gmail.com", "website_url": "https://airisdentalclinic.com"},
    {"name": "Dent Smile Accordion", "city": "Jakarta Utara", "email": "dentsmileaccordion@gmail.com", "website_url": "https://klinikdentsmile.com"},
    {"name": "Smile+ Dental Studio", "city": "Jakarta", "email": "smileplus.senayan@gmail.com", "website_url": "https://smileplusdental.co.id"},
    {"name": "Doctor+Dentist", "city": "Jakarta Barat", "email": "klinikdoctordentist@gmail.com", "website_url": "https://implantgigi.com"},
    {"name": "Dentin Dental Innovation", "city": "Surabaya", "email": "dentindentist@gmail.com", "website_url": ""},
    {"name": "Prada's Dental Bali", "city": "Bali", "email": "pradasdentalbali@gmail.com", "website_url": "https://pradasdentalbali.com"},
    {"name": "Klinik Ahsan Medika", "city": "Serang", "email": "klinik.ahsan.medika@gmail.com", "website_url": ""},
    {"name": "Dermabelu Aesthetic Clinic", "city": "Subang", "email": "klinikdermabelu@gmail.com", "website_url": "https://dermabelu.id"},
    {"name": "Del'amour Aesthetic Yogyakarta", "city": "Yogyakarta", "email": "delamouraesthetic@gmail.com", "website_url": ""},
    {"name": "Klinik Azka Nadifah", "city": "Makassar", "email": "klinik2.aznadifa@gmail.com", "website_url": ""},
    {"name": "Klinik Pratama Adian Dra Medika", "city": "Bandung", "email": "adiandramedika@gmail.com", "website_url": "https://adiandramedika.com"},
    {"name": "Klinik Mata Utama Maluku", "city": "Maluku", "email": "kutamamaluku@gmail.com", "website_url": "https://klinikmatautamamaluku01.com"},
    {"name": "Indramayu Eye Center", "city": "Indramayu", "email": "eyecenterindramayu@gmail.com", "website_url": "https://eyecenterindramayu.com"},
    {"name": "A3 Physio Center", "city": "Yogyakarta", "email": "a3physiocenter@gmail.com", "website_url": "https://a3physiocenter.com"},
    {"name": "Sirkum Smile Indonesia", "city": "Pangandaran", "email": "sirkumsmileind@gmail.com", "website_url": "https://sirkumsmileindonesia.com"},
    {"name": "SOENAT.ID", "city": "Indonesia", "email": "thesoenat@gmail.com", "website_url": "https://soenat.id"},
    {"name": "dR. Sunatku", "city": "Surabaya", "email": "drsunatku@gmail.com", "website_url": "https://doktersunatku.com"},
    {"name": "Khitan Center Semarang", "city": "Semarang", "email": "khitancentersemarang@gmail.com", "website_url": "https://khitancentersemarang.com"},
    {"name": "O-Smile Laser Dental Clinic", "city": "Yogyakarta", "email": "osmilelaserdental@gmail.com", "website_url": "https://o-smiledental.com"},
    {"name": "Medikids Solo", "city": "Surakarta", "email": "medikidssolo@gmail.com", "website_url": ""},
    {"name": "Medikids Palembang", "city": "Palembang", "email": "palembangmedikids@gmail.com", "website_url": ""},
    {"name": "Klinik Pratama Kokits Medika", "city": "Tangerang", "email": "kokitsmedika@gmail.com", "website_url": "https://kokitsmedika.com"},
    {"name": "Klinik Andalan", "city": "Tangerang", "email": "rafaandalansejahtera@gmail.com", "website_url": "https://klinik-andalan.com"},
    {"name": "Kaia Clinic", "city": "Cikarang", "email": "halo@kaiaclinic.com", "website_url": "https://kaiaclinic.com"},
    {"name": "Klinik Citra Ardhita Medifarma", "city": "Cikarang", "email": "marketing@medicalcitra.com", "website_url": "https://citraardhita.com"},
    {"name": "Kineo Clinic", "city": "Jakarta", "email": "kineoclinic@gmail.com", "website_url": ""},
    {"name": "Klinik Fertilitas MAJJA", "city": "Jakarta Pusat", "email": "fertilityklinik@gmail.com", "website_url": "https://fertilityklinik.com"},
    {"name": "Klinik Nayaka Batam", "city": "Batam", "email": "nayakatiban002@gmail.com", "website_url": ""},
    {"name": "Dr's Clinique Batam", "city": "Batam", "email": "drsclinique@gmail.com", "website_url": "https://drsclinique.com"},
    {"name": "Clariskin Clinic", "city": "Surabaya", "email": "info@clariskin.co.id", "website_url": "https://clariskin.co.id"},
    {"name": "Lumi Clinic", "city": "Denpasar", "email": "info@lumiclinic.com", "website_url": "https://lumiclinic.com"},
    {"name": "Klinik Utama Swa Indomedika", "city": "Jakarta Pusat", "email": "swaindomedika@gmail.com", "website_url": ""},
    {"name": "Youth and Beauty Clinic", "city": "Jakarta Pusat", "email": "youthbeauty.menteng@gmail.com", "website_url": ""},
    {"name": "Ultimo Clinic", "city": "Jakarta Selatan", "email": "sales@ultimoclinic.com", "website_url": ""},
    {"name": "Wijaya Medika Cilincing", "city": "Jakarta Utara", "email": "wijaya_medika@yahoo.com", "website_url": ""},
    {"name": "Wijaya Platinum Skin Care", "city": "Jakarta Utara", "email": "melatijuwono2@gmail.com", "website_url": ""},
    {"name": "Sumia Klinik", "city": "Jakarta Pusat", "email": "sumiabenhil@gmail.com", "website_url": ""},
    {"name": "Klinik Utama Melati Bunda", "city": "Bandung", "email": "klinikliliwahyu@gmail.com", "website_url": ""},
    {"name": "Klinik Anugrah Surabaya", "city": "Surabaya", "email": "info@klinikanugrah.com", "website_url": "https://klinikanugrah.com"},
    {"name": "Klinik Utama An-Nur Medical Center", "city": "Yogyakarta", "email": "annuryog@yahoo.com", "website_url": ""},
    {"name": "Klinik Utama Puri Waras", "city": "Semarang", "email": "klinik@puriwaras.com", "website_url": "https://puriwaras.com"},
    {"name": "Klinik Utama Centrum Semarang", "city": "Semarang", "email": "centrumsmg@yahoo.com", "website_url": ""},
    {"name": "Klinik Utama Imam Bonjol (IBL)", "city": "Semarang", "email": "ibl_klinik@yahoo.com", "website_url": ""},
    {"name": "Klinik Utama Sari Medika Ambarawa", "city": "Semarang", "email": "kliniksarmed38@gmail.com", "website_url": "https://kliniksarimedika.com"},
    {"name": "Belova Skin & Beauty", "city": "Surakarta", "email": "cs@belovaskin.id", "website_url": "https://belovaskin.id"},
    {"name": "Dentalogy Dental Care", "city": "Jakarta Selatan", "email": "dentist@dentalogy.net", "website_url": "https://dentalogy.net"},
    {"name": "Santo Dental", "city": "Indonesia", "email": "dentalsanto@gmail.com", "website_url": "https://santodentalid.com"},
    {"name": "Dental Room Surabaya", "city": "Surabaya", "email": "dentalroom168@gmail.com", "website_url": "https://dentalroomindonesia.id"},
    {"name": "Family Dentistry", "city": "Jakarta Selatan", "email": "family_dentistry02@yahoo.co.id", "website_url": "https://familydentistry.id"},
    {"name": "Novi's Clinic", "city": "Bekasi", "email": "info@novis.co.id", "website_url": "https://novis.co.id"},
    {"name": "DNY Skincare", "city": "Surabaya", "email": "dnyskincare.official@gmail.com", "website_url": "https://dnyskincare.com"},
    {"name": "Klinik Pratama Warmadewa", "city": "Denpasar", "email": "klinikpratama.warmadewa@gmail.com", "website_url": ""},
    {"name": "Klinik Pratama Prima Medica Nusantara", "city": "Medan", "email": "polimed@ptpmn.co.id", "website_url": "https://ptpmn.co.id"},
    {"name": "Euro Dent Clinic", "city": "Jakarta Selatan", "email": "epiwalk@eurodentclinic.com", "website_url": "https://eurodentclinic.com"},
    {"name": "Dentist & Dentists Clinic", "city": "Jakarta Selatan", "email": "dentist.dentists@gmail.com", "website_url": "https://dentist.co.id"},
    {"name": "JNJ Dental Care", "city": "Jakarta Utara", "email": "jnjdentalcentre@gmail.com", "website_url": "https://jnjdentalcare.com"},
    {"name": "Amala Clinic", "city": "Jakarta Selatan", "email": "info@amalaclinic.com", "website_url": "https://amalaclinic.com"},
    {"name": "Airmedical Clinic Balikpapan", "city": "Balikpapan", "email": "info@amc-balikpapan.com", "website_url": "https://amc-balikpapan.com"},
    {"name": "Indomec Medical Klinik", "city": "Balikpapan", "email": "grha.indomec@gmail.com", "website_url": ""},
    {"name": "Tirta Medical Centre", "city": "Indonesia", "email": "relations@tirta.co.id", "website_url": "https://tirta.co.id"},
    {"name": "Klinik Utama Batam Eye Care", "city": "Batam", "email": "info@batameyecare.id", "website_url": "https://batameyecare.id"},
    {"name": "Jakarta Rehab Clinic", "city": "Jakarta", "email": "jakartarehabclinic@gmail.com", "website_url": "https://jakartarehabclinic.com"},
    {"name": "Get Dentist", "city": "Jakarta Barat", "email": "info@getdentist-id.com", "website_url": "https://getdentist-id.com"},
    {"name": "Grin Dental Clinic", "city": "Bekasi", "email": "info@grindental.com", "website_url": "https://grindent.id"},
    {"name": "Salsabila Dental Care", "city": "Bekasi", "email": "contact@salsabiladentalcare.id", "website_url": "https://salsabiladentalcare.id"},
    {"name": "Galaxy Orthodontic Center", "city": "Bekasi", "email": "galaxyorthocenter@gmail.com", "website_url": "https://galaxyorthocenter.id"},
    {"name": "Smiling Dental", "city": "Tangerang Selatan", "email": "smilingbsd@gmail.com", "website_url": "https://smilingdental.co.id"},
    {"name": "Meridien BSD Dental Clinic", "city": "Tangerang Selatan", "email": "info@meridien.com", "website_url": "https://meridienbsd.com"},
    {"name": "Klinik YKS", "city": "Tangerang", "email": "admin@klinikyks.com", "website_url": "https://klinikyks.com"},
    {"name": "Klinik Edelweiss Bandung", "city": "Bandung", "email": "marketing.klinik@edelweiss.id", "website_url": "https://klinikedelweiss.id"},
    {"name": "I'm Dental Specialist", "city": "Semarang", "email": "imcaring@imdentalspecialist.com", "website_url": "https://imdentalspecialist.com"},
    {"name": "EZMO Dental Aesthetic Clinic", "city": "Surabaya", "email": "info@ezmodental.com", "website_url": "https://ezmodental.com"},
    {"name": "Shiny Smile Dental Clinic", "city": "Surabaya", "email": "contact@shinysmiledentalclinic.com", "website_url": "https://shinysmiledentalclinic.com"},
    {"name": "Mesach Dentistry", "city": "Surabaya", "email": "mesach.dentistry@gmail.com", "website_url": "https://mesachdentistry.com"},
    {"name": "Ederma Clinic", "city": "Jakarta Selatan", "email": "official@ederma.co.id", "website_url": "https://ederma.co.id"},
    {"name": "Holistique Clinic", "city": "Jakarta Selatan", "email": "info@holistiqueclinic.co.id", "website_url": "https://holistiqueclinic.co.id"},
    {"name": "Klinik My Dentist", "city": "Depok", "email": "admin@klinikmydentist.com", "website_url": "https://klinikmydentist.com"},
    {"name": "eRDe Dental Care", "city": "Bogor", "email": "info@erdedentalcare.com", "website_url": ""},
    {"name": "Dharma Dental Clinic", "city": "Karawang", "email": "kurniawan@dharmadentalclinic.com", "website_url": "https://dharmadentalclinic.com"},
    {"name": "Andini Dental", "city": "Yogyakarta", "email": "kontak@andinidental.com", "website_url": "https://andinidental.com"},
    {"name": "Joy Dental Clinic", "city": "Yogyakarta", "email": "joydental.yogya@yahoo.com", "website_url": ""},
    {"name": "Bali 911 Dental Clinic", "city": "Denpasar", "email": "info@bali911dentalclinic.com", "website_url": "https://bali911dentalclinic.com"},
    {"name": "Bali Dentica Clinic", "city": "Denpasar", "email": "info.balidentica@gmail.com", "website_url": "https://balidentica.com"},
    {"name": "Praktek drg. Luh Putu Eka Sriwijayanti", "city": "Denpasar", "email": "ekasriwijayanti.drg@gmail.com", "website_url": "https://drgekasriwijayanti.com"},
    {"name": "UPG Dental Care", "city": "Makassar", "email": "upgdentalcare@gmail.com", "website_url": "https://upgdental.com"},
    {"name": "Medan Dental Center", "city": "Medan", "email": "info@medandentalcenter.id", "website_url": "https://medandentalcenter.id"},
    {"name": "Klinik Gigi Senyum dan Senyum", "city": "Medan", "email": "business@senyumdansenyum.com", "website_url": "https://senyumdansenyum.com"},
    {"name": "Glafidsya Aesthetic Clinic", "city": "Bandung", "email": "info@glafidsyamedika.com", "website_url": "https://glafidsyamedika.com"},
    {"name": "Klinik Utama Sahabat Medika", "city": "Surabaya", "email": "info@klinik-sahabat-medika.com", "website_url": "https://sahabatmedika.com"},
    {"name": "Halim Dental Clinic", "city": "Jakarta Pusat", "email": "info@halimdental.com", "website_url": "https://halimdental.com"},
    {"name": "Klinik Gigi Dewi Anastasia", "city": "Jakarta Timur", "email": "klinikgigidewianastasia@gmail.com", "website_url": "https://klinikgigianastasia.com"},
    {"name": "DENTA Clinic", "city": "Tangerang Selatan", "email": "denta.alamsutera@gmail.com", "website_url": ""},
    {"name": "Aesthetics Dental Care", "city": "Tangerang Selatan", "email": "hello@adcsmiles.co", "website_url": "https://adcsmiles.co"},
    {"name": "Klinik Anakku", "city": "Jakarta Timur", "email": "info@anakku.id", "website_url": "https://anakku.id"},
    {"name": "KiddieCare Centre", "city": "Jakarta Utara", "email": "info@kiddiecarecentre.com", "website_url": "https://kiddiecarecentre.com"},
    {"name": "Klinik Anak AP&AP", "city": "Jakarta Selatan", "email": "apap_pediatric@yahoo.com", "website_url": "https://klinikanakapap.com"},
    {"name": "NK Health", "city": "Jakarta Barat", "email": "contact@nkhealth.fit", "website_url": "https://nk-health.com"},
    {"name": "Painfree Sehat", "city": "Jakarta Utara", "email": "info@painfreesehat.co.id", "website_url": "https://painfreesehat.co.id"},
    {"name": "Klinik Swasti Abhinaya", "city": "Malang", "email": "swastiabhinava@gmail.com", "website_url": ""},
    {"name": "Laboratorium Klinik Budi Sehat", "city": "Surakarta", "email": "info@budisehat.com", "website_url": "https://budisehat.com"},
    {"name": "Swa Dental Care", "city": "Surakarta", "email": "admin@swadentalcare.com", "website_url": "https://swadentalcare.com"},
    {"name": "Divine Clinic", "city": "Denpasar", "email": "info@divineclinicbali.com", "website_url": "https://divineclinic.co.id"},
    {"name": "Lumina Aesthetics Clinic", "city": "Badung", "email": "enquiries@luminaaesthetics.com", "website_url": "https://luminaaesthetics.com"},
    {"name": "Mysa Clinic", "city": "Badung", "email": "canggu@mysaclinicbali.com", "website_url": "https://mysaclinicbali.com"},
    {"name": "Arshe Beaute Medan", "city": "Medan", "email": "arshebeaute@gmail.com", "website_url": "https://arshebeaute.com"},
    {"name": "Q Derma Clinic", "city": "Medan", "email": "info@qdermaclinic.com", "website_url": "https://qdermaclinic.com"},
    {"name": "Klinik Pratama Mesuji Medical Center", "city": "Lampung", "email": "admin@mesujimedical.id", "website_url": "https://mesujimedicalcenter.com"},
    {"name": "Klinik Pratama Mutiara Bunda", "city": "Semarang", "email": "info@mutiarabundasemarang.com", "website_url": "https://mutiarabundasemarang.com"},
    {"name": "Klinik Pratama Diponegoro 1", "city": "Semarang", "email": "klinikdiponegoro1@undipmaju.co.id", "website_url": "https://undipmaju.co.id"},
    {"name": "Klinik dr. Lee", "city": "Surakarta", "email": "drlee.clinic@yahoo.com", "website_url": ""},
    {"name": "Klinik Pratama Rejosari Husada", "city": "Klaten", "email": "prabawatama.indonesia@gmail.com", "website_url": "https://prabawatama.com"},
    {"name": "Klinik Utama Global", "city": "Jakarta Pusat", "email": "global.klinik@gmail.com", "website_url": ""},
    {"name": "Klinik Utama Clinique Suisse", "city": "Jakarta Pusat", "email": "admincs@cliniquesuisse.co.id", "website_url": ""},
    {"name": "Sozo Skin Clinic", "city": "Jakarta", "email": "info@sozoskinclinic.com", "website_url": "https://sozoskinclinic.com"},
    {"name": "Rumah Sunat dr. Mahdian", "city": "Bekasi", "email": "info@rumahsunatdrmahdian.com", "website_url": "https://rumahsunatdrmahdian.com"},
    {"name": "Klinik Sunat Ar-Rasyid", "city": "Jakarta Pusat", "email": "info@kliniksunatarrasyid.com", "website_url": "https://kliniksunatarrasyid.com"},
    {"name": "Klinik Utama Mataram Medical Center", "city": "Mataram", "email": "matarammc@yahoo.com", "website_url": ""},
    {"name": "Klinik Utama Ibunda Yogyakarta", "city": "Yogyakarta", "email": "info@klinik-ibunda.com", "website_url": "https://klinik-ibunda.com"},
    {"name": "Klinik SehatQ Serpong", "city": "Tangerang Selatan", "email": "sales@kliniksehatq.com", "website_url": "https://kliniksehatq.com"},
    {"name": "Precious Me Clinic", "city": "Tangerang Selatan", "email": "info@preciousmeclinic.com", "website_url": "https://preciousmeclinic.com"},
    {"name": "Tanzil Dental Care", "city": "Jakarta Barat", "email": "admin@tanzildentalcare.com", "website_url": "https://tanzildentalcare.com"},
    {"name": "Medikids Pondok Indah", "city": "Jakarta Selatan", "email": "medikids.pondokindah@mhdc.co.id", "website_url": "https://mhdc.co.id"},
    {"name": "Happy Dental Clinic", "city": "Jakarta Selatan", "email": "contact@happydentalclinic.com", "website_url": "https://happydentalclinic.com"},
    {"name": "Calysta Skin Care", "city": "Bandung", "email": "calystaskincare@yahoo.com", "website_url": "https://calystaskincare.co.id"},
    {"name": "Latika Beauty Care", "city": "Bogor", "email": "admin@latikadermaindonesia.com", "website_url": "https://latikadermaindonesia.com"},
    {"name": "UbudCare Clinic", "city": "Gianyar", "email": "contact@ubudcare.com", "website_url": "https://ubudcare.com"},
    {"name": "Bali Medical Service", "city": "Badung", "email": "canggu@balimedicalservice.com", "website_url": "https://balimedicalservice.com"},
    {"name": "The Medical Bali", "city": "Denpasar", "email": "admin@themedical.id", "website_url": "https://themedical.id"},
    {"name": "Klinik Utama Permata Hati", "city": "Bandung", "email": "contact@klinikutamapermatahati.com", "website_url": "https://klinikutamapermatahati.com"},
    {"name": "Klinik Utama Geriatri Wijayakusuma", "city": "Bogor", "email": "humas_geriatriwijayakusuma@yahoo.com", "website_url": "https://klinikgeriatriwijayakusuma.com"},
    {"name": "CS Dental", "city": "Denpasar", "email": "info@csmilebali.id", "website_url": "https://csdental.id"},
    {"name": "ESKIN Clinic", "city": "Bekasi", "email": "info@eskinclinic.co.id", "website_url": "https://eskinclinic.co.id"},
    {"name": "Airin Skin Clinic", "city": "Bandung", "email": "info@airinbeautycare.co", "website_url": "https://airinbeautycare.co"},
    {"name": "Miseum Dermatology Clinic", "city": "Jakarta", "email": "admin@miseum.id", "website_url": "https://miseum.id"},
    {"name": "Klinik Pratama dr. Christi", "city": "Semarang", "email": "klinikdrchristi@gmail.com", "website_url": "https://klinikdrchristi.com"},
    {"name": "WED Aesthetic Clinic", "city": "Sukoharjo", "email": "clinic.wed@gmail.com", "website_url": ""},
    {"name": "Klinik Kasih Bunda Pekanbaru", "city": "Pekanbaru", "email": "kasihbunda.pku@gmail.com", "website_url": ""},
    {"name": "Klinik Utama Panacea Batam", "city": "Batam", "email": "marketing@klinikutamapanacea.com", "website_url": ""},
    {"name": "Klinik Pratama Islamic Center Samarinda", "city": "Samarinda", "email": "klinikislamicofficial@gmail.com", "website_url": ""},
    {"name": "Klinik Pratama meDIA Farma", "city": "Samarinda", "email": "corporate@klinikmediafarma.com", "website_url": ""},
    {"name": "Physio Medical Clinic", "city": "Jakarta Selatan", "email": "info@physiomedicalclinic.com", "website_url": "https://physiomedicalclinic.com"},
    {"name": "Spine Clinic Family Holistic", "city": "Jakarta Barat", "email": "info@spineclinic.id", "website_url": "https://spineclinic.id"},
    {"name": "CWB Lab", "city": "Jakarta Pusat", "email": "info@cwblab.id", "website_url": "https://cwblab.id"},
    {"name": "Diagnos Laboratorium Utama", "city": "Jakarta Pusat", "email": "info@diagnos.co.id", "website_url": "https://diagnos.co.id"},
    {"name": "Biotest Laboratorium Klinik", "city": "Bandung", "email": "info@biotest.co.id", "website_url": "https://biotest.co.id"},
    {"name": "Parahita Diagnostic Center", "city": "Surabaya", "email": "medical@labparahita.com", "website_url": "https://labparahita.com"},
    {"name": "Klinik Pratama Mutiara Medicare", "city": "Bekasi", "email": "medicaremutiara@gmail.com", "website_url": "https://mutiaramedicare.id"},
    {"name": "Klinik Elyassa Medika", "city": "Cirebon", "email": "cselyassa23@gmail.com", "website_url": "https://elyassamedika.com"},
    {"name": "Nawaya Skin Clinic", "city": "Surabaya", "email": "info@nawayaclinic.com", "website_url": ""},
    {"name": "Farina Beauty Clinic", "city": "Karawang", "email": "info@farinabeautyclinic.com", "website_url": "https://farinabeautyclinic.com"},
    {"name": "Alpha IVF and Women Specialists", "city": "Jakarta", "email": "info@alphaivfcentre.co.id", "website_url": "https://alphaivfcentre.co.id"},
    {"name": "Klinik Utama Dr. Indrajana", "city": "Jakarta", "email": "info@drindrajana.com", "website_url": "https://klinikdrindrajana.com"},
    {"name": "Vena Wasir Center", "city": "Bekasi", "email": "marketingvenawasir@gmail.com", "website_url": "https://venawasir.co.id"},
    {"name": "Senopati Therapy Center", "city": "Jakarta Selatan", "email": "info@senopatitherapy.com", "website_url": "https://senopatitherapy.com"},
    {"name": "Lotus Clinic", "city": "Jakarta Utara", "email": "info@lotusclinic-id.com", "website_url": "https://lotusclinic-id.com"},
    {"name": "Klinik Utama Kiera", "city": "Bandung Barat", "email": "admin@kieraclinic.com", "website_url": "https://kieraclinic.com"},
    {"name": "Klinik Pratama Imani Bogor", "city": "Bogor", "email": "drfitri.klinikimanibogor@gmail.com", "website_url": ""},
    {"name": "Klinik Pelita Sehat", "city": "Bogor", "email": "pelitasehat.045@gmail.com", "website_url": ""},
    {"name": "The TamTam Therapy Centre", "city": "Jakarta", "email": "thetamtam.official@gmail.com", "website_url": "https://tamtam.co.id"},
    {"name": "Lineation Centre", "city": "Bandung", "email": "me@lineation.co.id", "website_url": "https://lineation.co.id"},
    {"name": "Sunset Dental Bali", "city": "Badung", "email": "info@sunsetdentalbali.com", "website_url": "https://sunsetdentalbali.com"},
    {"name": "Surabaya Eye Clinic", "city": "Surabaya", "email": "contact@surabayaeyeclinic.co.id", "website_url": ""},
    {"name": "Bocah Indonesia Fertility Center", "city": "Jakarta Utara", "email": "admin@bocahindonesia.com", "website_url": "https://bocahindonesia.com"},
    {"name": "Morula IVF Indonesia", "city": "Jakarta Pusat", "email": "contact.center@morulaivf.co.id", "website_url": "https://morulaivf.co.id"},
    {"name": "Bali Fertility Centre", "city": "Denpasar", "email": "info@balifertilitycentre.com", "website_url": "https://balifertilitycentre.com"},
    {"name": "Smart Fertility Clinic", "city": "Jakarta", "email": "patientsupport@smartfertilityclinic.com", "website_url": "https://smartfertilityclinic.com"},
    {"name": "Asha IVF Indonesia", "city": "Surabaya", "email": "support@ashaivfindonesia.com", "website_url": "https://ashaivf.id"},
    {"name": "Bali International Dental Center", "city": "Denpasar", "email": "info@bidcbali.com", "website_url": "https://bidcbali.com"},
    {"name": "Shine Dental Care Bali", "city": "Badung", "email": "info@sdcdentalbali.com", "website_url": "https://sdcdentalbali.com"},
    {"name": "Kerobokan Dentis", "city": "Badung", "email": "contact.kerobokandentis@gmail.com", "website_url": "https://kerobokandentis.com"},
    {"name": "BMDerma Clinical Dermatology", "city": "Tangerang Selatan", "email": "info@bmderma.com", "website_url": "https://bmderma.com"},
    {"name": "MedikPro Aesthetic Clinic", "city": "Jakarta Selatan", "email": "info@medikpro.co.id", "website_url": "https://medikpro.co.id"},
    {"name": "Klinik Spesialis Kulit dan Kelamin Pramudia", "city": "Jakarta Barat", "email": "infodok@pramudia.co.id", "website_url": "https://pramudia.co.id"},
    {"name": "Puriva Aesthetic Clinic", "city": "Badung", "email": "info@puriva.id", "website_url": "https://puriva.id"},
    {"name": "Youthology Aesthetic Clinic", "city": "Jakarta Selatan", "email": "cs@youthologyclinic.co.id", "website_url": "https://youthologyclinic.co.id"},
    {"name": "Nano Glow Aesthetic Clinic", "city": "Jakarta Utara", "email": "contactsupport@nanoglow.co.id", "website_url": "https://nanoglow.co.id"},
    {"name": "Global Doctor Indonesia", "city": "Jakarta Selatan", "email": "info@globaldoctor.co.id", "website_url": ""},
    {"name": "Klinik Utama An-Nur Medical Centre", "city": "Jakarta", "email": "mcanr1992@gmail.com", "website_url": "https://annurjakarta.com"},
    {"name": "Klinik Kirana Homecare", "city": "Jakarta", "email": "info@klinikkirana.com", "website_url": "https://homecaredokter.com"},
    {"name": "Dokter Home Care", "city": "Jakarta", "email": "lifecare.mc8b@gmail.com", "website_url": ""},
    {"name": "Home Care Medis", "city": "Surabaya", "email": "info@homecaremedis.co.id", "website_url": "https://homecaremedis.co.id"},
    {"name": "Indo Homecare", "city": "Jakarta", "email": "indohomecare@gmail.com", "website_url": "https://indohomecare.co.id"},
    {"name": "Klinik Gibran Medica Utama", "city": "Sidoarjo", "email": "swijaya9@gmail.com", "website_url": ""},
    {"name": "Klinik Anggrek", "city": "Jakarta Utara", "email": "klinikanggrekcs@gmail.com", "website_url": "https://klinikanggrek.com"},
    {"name": "Klinik DokterWay", "city": "Bekasi", "email": "marcomm.drway@gmail.com", "website_url": "https://dokterway.com"},
    {"name": "Azqiara Klinik Estetik", "city": "Yogyakarta", "email": "callcenter@azqiara-skin.co.id", "website_url": "https://azqiara-skin.com"},
    {"name": "Fulla Skincare Clinic", "city": "Sleman", "email": "cs@fulla.id", "website_url": "https://fulla.id"},
    {"name": "Dermaluxe Clinic", "city": "Semarang", "email": "cs@dermaluxeclinic.com", "website_url": "https://dermaluxeclinic.com"},
    {"name": "SKIN+ Clinic", "city": "Semarang", "email": "marketingskinplus@gmail.com", "website_url": "https://skinplusclinic.com"},
    {"name": "HiDental Clinic", "city": "Jakarta Pusat", "email": "halo@hidental.id", "website_url": "https://hidental.id"},
    {"name": "Maesa Dental Clinic", "city": "Jakarta Selatan", "email": "halo@maesadental.com", "website_url": "https://maesadental.com"},
    {"name": "Mission Medical Bali", "city": "Badung", "email": "info@missionmedicalbali.com", "website_url": "https://missionmedicalbali.com"},
    {"name": "Body Lab Bali", "city": "Badung", "email": "info@bodylabbali.com", "website_url": "https://bodylabbali.com"},
    {"name": "Klinik Sehat Ginjal", "city": "Depok", "email": "kliniksehatginjal@gmail.com", "website_url": "https://kliniksehatginjal.com"},
    {"name": "Klinik Utama Hemolife", "city": "Bandung", "email": "info@hemolife.co.id", "website_url": "https://hemolife.co.id"},
    {"name": "Smile Cloud Dental Clinic", "city": "Batam", "email": "smileclouddental@gmail.com", "website_url": "https://smileclouddental.com"},
    {"name": "Holiskin Aesthetic Clinic", "city": "Balikpapan", "email": "claudine.herda@gmail.com", "website_url": ""},
    {"name": "De Mojess Skin and Hair Clinic", "city": "Balikpapan", "email": "demojess.id@gmail.com", "website_url": ""},
    {"name": "Fordeys Skin Clinic", "city": "Balikpapan", "email": "djombzz@yahoo.com", "website_url": ""},
    {"name": "Sukabumi Sehat Prima", "city": "Sukabumi", "email": "sukabumisehatprima070819@gmail.com", "website_url": "https://sukabumisehatprima.com"},
    {"name": "Klinik Pratama YPP Tegal", "city": "Tegal", "email": "ypptegal@gmail.com", "website_url": "https://ypptegal.com"},
    {"name": "Klinik Pratama Perintis", "city": "Tegal", "email": "klinikpratamaperintis@gmail.com", "website_url": "https://klinikperintis.my.id"},
    {"name": "Klinik Pratama Aisyiyah Hj. Mafroh", "city": "Tegal", "email": "drtamtomo@gmail.com", "website_url": ""},
    {"name": "Klinik Pratama Mardi Santoso", "city": "Kudus", "email": "kpmardisantoso@gmail.com", "website_url": "https://mardisantoso.com"},
    {"name": "NR Care Spesialis Luka Diabetes", "city": "Jakarta", "email": "nrcarespesialislukadiabetes@gmail.com", "website_url": "https://nrcare.my.id"},
    {"name": "Jakarta Stemcell Centre", "city": "Jakarta Pusat", "email": "info@jakartastemcellcentre.id", "website_url": "https://jakartastemcellcentre.id"},
    {"name": "Stem Cells Indo", "city": "Badung", "email": "info@stemcellsindo.com", "website_url": "https://stemcellsindo.com"},
    {"name": "Klinik Regeneratif Indonesia", "city": "Denpasar", "email": "bd@juaraholding.com", "website_url": "https://klinikregeneratif.com"},
    {"name": "Klinik Pratama Batok Medika", "city": "Madiun", "email": "batoxmedika1402@gmail.com", "website_url": ""},
    {"name": "Klinik Pratama Madinah Wuluhan", "city": "Jember", "email": "klinikmadinahwuluhan@gmail.com", "website_url": ""},
    {"name": "Beautylogica Clinic", "city": "Jakarta", "email": "beautylogicaclinic@gmail.com", "website_url": "https://beautylogicaclinic.com"},
    {"name": "Dermafirst Aesthetic Clinic", "city": "Bogor", "email": "aesthetic.dermafirst@gmail.com", "website_url": "https://dermafirstclinic.com"},
    {"name": "Zolla Skin and Slim Clinic", "city": "Bogor", "email": "zollaclinic@gmail.com", "website_url": "https://klinikkecantikanzolla.id"},
    {"name": "Klinik Pratama Zebe Beata Medika", "city": "Tulang Bawang Barat", "email": "klinik.zbm@gmail.com", "website_url": "https://zebebeatamedika.com"},
    {"name": "Klinik Pratama Kei Medika", "city": "Jambi", "email": "kei.medika@gmail.com", "website_url": "https://keimedika.com"},
    {"name": "Klinik Pratama Mecca Rizqi", "city": "Banjarbaru", "email": "klinikpratama.meccarizqi@gmail.com", "website_url": ""},
    {"name": "Klinik Dokter L", "city": "Banjarmasin", "email": "dokterlklinik@gmail.com", "website_url": "https://klinikdokterl.com"},
    {"name": "Praktik dr. Indro Wibowo Sejati", "city": "Banjarmasin", "email": "indrowibowosejati@gmail.com", "website_url": "https://proktologibanjarmasin.com"},
    {"name": "Neuropain Klinik Neurologi dan Nyeri", "city": "Makassar", "email": "neuropain.id@gmail.com", "website_url": "https://neuropain.id"},
    {"name": "Klinik Utama GLOJAS", "city": "Jakarta Utara", "email": "admin@glojasspecialist.com", "website_url": "https://glojasspecialist.com"},
    {"name": "Miracle Aesthetic Clinic", "city": "Surabaya", "email": "contact@miracle-clinic.com", "website_url": "https://miracle-clinic.com"},
    {"name": "Klinik Pratama Mitra Sehati", "city": "Boyolali", "email": "mitrasehati@gmail.com", "website_url": ""},
    {"name": "Klinik Pratama Milla Husada", "city": "Boyolali", "email": "millahusada10.08@gmail.com", "website_url": "https://klinikmillahusada.com"},
    {"name": "Klinik Pratama Imron Medik", "city": "Boyolali", "email": "dryuni92@gmail.com", "website_url": ""},
    {"name": "All Care Dental Centre", "city": "Jakarta Selatan", "email": "info@allcaredentalcentre.com", "website_url": "https://allcaredentalcentre.com"},
    {"name": "KER Dental Clinic", "city": "Bandung", "email": "halo@kerdental.com", "website_url": "https://kerdental.com"},
    {"name": "The Smile Orthodontic Clinic", "city": "Tangerang", "email": "thesmiledentalclinicinfo@gmail.com", "website_url": "https://thesmileorthodontic.com"},
    {"name": "Identistree Dental Clinic", "city": "Tangerang Selatan", "email": "info@identistree.com", "website_url": "https://identistree-clinic.com"},
    {"name": "Berseri Dental Clinic", "city": "Jakarta Pusat", "email": "berseridentalclinic@gmail.com", "website_url": "https://bersericlinic.com"},
    {"name": "Victoria Dental Center", "city": "Jakarta Pusat", "email": "info@victoria-dental-center.com", "website_url": ""},
    {"name": "SmileWorks Dental Care", "city": "Jakarta Utara", "email": "info@smileworks.id", "website_url": "https://smileworks.id"},
    {"name": "Be Smile Dental Care", "city": "Jakarta Utara", "email": "besmile.dentalcare@gmail.com", "website_url": "https://besmiledentalcare.com"},
    {"name": "Precious Dental Care", "city": "Jakarta Utara", "email": "preciousdental1@gmail.com", "website_url": "https://preciousdentalcare.id"},
    {"name": "Harmony Dental Clinic", "city": "Jakarta Utara", "email": "clinicharmonydental@gmail.com", "website_url": "https://harmonydentaljakarta.com"},
    {"name": "Klinik Pratama Qirani", "city": "Jakarta Timur", "email": "admin@klinikqirani.com", "website_url": "https://klinikqirani.com"},
    {"name": "Diri Clinic", "city": "Depok", "email": "support@diricare.com", "website_url": "https://diricare.com"},
    {"name": "Caterpillar Children Clinic", "city": "Surabaya", "email": "caterpillar.children.clinic@gmail.com", "website_url": "https://caterpillarchildrenclinic.com"},
    {"name": "Riau Eye Center", "city": "Pekanbaru", "email": "klinikmatarec@riaueyecenter.com", "website_url": "https://riaueyecenter.com"},
    {"name": "Klinik Utama SMC Denpasar", "city": "Denpasar", "email": "info@kliniksmc.com", "website_url": "https://kliniksmc.com"},
    {"name": "Bening Psikologi", "city": "Sleman", "email": "beningklinikpsikologi@gmail.com", "website_url": "https://beningpsikologi.com"},
    {"name": "Lifespring Konseling", "city": "Jakarta Barat", "email": "lifespringkonseling@gmail.com", "website_url": "https://lifespringkonseling.com"},
    {"name": "Enlighten Consulting", "city": "Bandung", "email": "admin@enlightenconsulting.co.id", "website_url": ""},
    {"name": "Statera Healing Studio", "city": "Bandung", "email": "contact@statera-hs.com", "website_url": ""},
    {"name": "Klinik Mom and Baby Mangga Besar", "city": "Jakarta Barat", "email": "momnbaby.clinic.manggabesar@gmail.com", "website_url": "https://momnbabyclinic.com"},
    {"name": "Klinik Utama Sehat Utama Senang", "city": "Jakarta Selatan", "email": "info.kliniksehatutamasenang@gmail.com", "website_url": "https://sehatutamasenang.id"},
    {"name": "Klinik Utama Keluarga Mulia", "city": "Jakarta Utara", "email": "kp.keluargamulia@gmail.com", "website_url": ""},
    {"name": "Klinik Pratama Mora Medika", "city": "Bekasi", "email": "klinikmora.tpc@gmail.com", "website_url": ""},
    {"name": "Made Ita Aesthetic Clinic", "city": "Denpasar", "email": "drmadeitabali@gmail.com", "website_url": "https://drmadeitabali.com"},
    {"name": "Matka Clinic", "city": "Surabaya", "email": "matkaestheva1@gmail.com", "website_url": ""},
    {"name": "Klinik Pratama Mulya Pekanbaru", "city": "Pekanbaru", "email": "klinik.mulya@yahoo.com", "website_url": ""},
    {"name": "Sentra Laktasi Indonesia", "city": "Jakarta Selatan", "email": "sentralaktasiindonesia@selasi.or.id", "website_url": "https://selasi.or.id"},
    {"name": "Ella Skin Care", "city": "Surakarta", "email": "wecare@ellaskincare.co.id", "website_url": "https://ellaskincare.co.id"},
    {"name": "Sunatan.com Clinic", "city": "Tangerang Selatan", "email": "sunatancom@gmail.com", "website_url": "https://sunatan.com"},
    {"name": "Sunat Hoky", "city": "Tangerang", "email": "sunathoky@gmail.com", "website_url": "https://sunathoky.com"},
    {"name": "Klinik Dokter Sunat Raphael", "city": "Bekasi", "email": "raphaelklinik@gmail.com", "website_url": "https://klinikraphael.com"},
    {"name": "Omah Sunat Bogor", "city": "Bogor", "email": "omah.sunat@gmail.com", "website_url": ""},
    {"name": "Sunat Tech", "city": "Bekasi", "email": "sunatech@gmail.com", "website_url": "https://sunattech.com"},
    {"name": "Rumah Sunat Bali", "city": "Denpasar", "email": "rumahsunatbali@gmail.com", "website_url": "https://rumahsunatbali.com"},
    {"name": "River Sunat Semarang", "city": "Semarang", "email": "rumahsunatsemarang@gmail.com", "website_url": "https://sunatindonesia.com"},
    {"name": "Rumah Sunat Pandawa", "city": "Kediri", "email": "rumahsunatpandawa@gmail.com", "website_url": "https://rumahsunatpandawa.id"},
    {"name": "Rumah Sunat Al Qoyyum", "city": "Tangerang", "email": "rumahsunattangerang@gmail.com", "website_url": "https://rumahsunattangerang.com"},
    {"name": "Klinik CDG Jakarta", "city": "Jakarta Pusat", "email": "klinikspesialiscdg@gmail.com", "website_url": "https://klinik-cdg.com"},
    {"name": "Indo Dental Center", "city": "Jakarta Selatan", "email": "hello@indodentalcenter.com", "website_url": "https://indodentalcenter.com"},
    {"name": "Sanur Medical Clinic", "city": "Denpasar", "email": "sanurmedicalclinic@gmail.com", "website_url": "https://sanurmedicalclinic.com"},
    {"name": "Unicare Clinic Bali", "city": "Badung", "email": "callcentermedicalbali@gmail.com", "website_url": "https://unicare-clinic.com"},
    {"name": "PhysioActive Indonesia", "city": "Jakarta Selatan", "email": "info@physioactive.id", "website_url": "https://physioactive.id"},
    {"name": "Physiotouch", "city": "Jakarta Selatan", "email": "info@physiotouch.id", "website_url": "https://physiotouch.id"},
    {"name": "Chareen Aesthetic Clinic", "city": "Medan", "email": "estetikachareen@gmail.com", "website_url": ""},
    {"name": "Klinik Alya Bloom", "city": "Medan", "email": "putrialyabloom@gmail.com", "website_url": "https://klinikalyabloom.com"},
    {"name": "Klinik Budi Mulia Medika", "city": "Palembang", "email": "rizkyayu1313@gmail.com", "website_url": ""},
    {"name": "Rata Dental Clinic", "city": "Jakarta Selatan", "email": "hello@rata.id", "website_url": "https://rata.id"},
    {"name": "OMDC Dental Clinic", "city": "Jakarta Utara", "email": "osg.sunter@omdc.co.id", "website_url": "https://omdc.co.id"},
    {"name": "Derma Express", "city": "Jakarta Barat", "email": "tawakal@derma-express.com", "website_url": "https://derma-express.com"},
    {"name": "Ovela Clinic", "city": "Jakarta Selatan", "email": "info@ovela-clinic.com", "website_url": "https://ovelaclinic.com"},
    {"name": "Klinik Peri Gigi", "city": "Yogyakarta", "email": "hello@klinikperigigi.com", "website_url": "https://klinikperigigi.com"},
    {"name": "Klinik Bina Sehat Semarang", "city": "Semarang", "email": "info@binasehat.com", "website_url": "https://binasehat.com"},
    {"name": "Oklusif Dental Care", "city": "Bandung", "email": "oklusif@gmail.com", "website_url": "https://oklusif.com"},
    {"name": "Medizen Clinic", "city": "Jakarta Selatan", "email": "admin@medizen.co.id", "website_url": "https://medizen.co.id"},
    {"name": "Sehati Klinik Tangerang", "city": "Tangerang", "email": "info@sehatiklinik.com", "website_url": "https://sehatiklinik.com"},
    {"name": "Klinik Rinra Medika", "city": "Gowa", "email": "rinramedikaklinik@gmail.com", "website_url": ""},
    {"name": "Klinik Barta Medika", "city": "Tabanan", "email": "bartamedika@gmail.com", "website_url": ""},
    {"name": "Klinik Cahaya Bunda Tabanan", "city": "Tabanan", "email": "cahayabundatabanan@gmail.com", "website_url": ""},
    {"name": "Confident Bali Dental Clinic", "city": "Badung", "email": "admin@balidentalclinic.com", "website_url": "https://balidentalclinic.com"},
    {"name": "Senopati Aesthetic Clinic", "city": "Jakarta Selatan", "email": "admin@senopatiaestheticclinic.com", "website_url": "https://senopatiaestheticclinic.com"},
    {"name": "Indonesian Prenatal Institute", "city": "Tangerang Selatan", "email": "info@prenatal.or.id", "website_url": "https://prenatal.or.id"},
    {"name": "SKYN Clinic", "city": "Jakarta Selatan", "email": "info@skyn-group.com", "website_url": "https://skynclinic.co.id"},
    {"name": "Dermaster Indonesia", "city": "Jakarta", "email": "customerservice.admin@dermaster-indonesia.com", "website_url": "https://dermaster.co.id"},
    {"name": "Klinik Hemodialisa Pandaoni", "city": "Jakarta Timur", "email": "klinikpandaoni@gmail.com", "website_url": ""},
    {"name": "Apotek dan Klinik FarmaDok", "city": "Bekasi", "email": "farmadok.id@gmail.com", "website_url": "https://farmadok.id"},
    {"name": "Klinik dan Apotek Medika Farma", "city": "Makassar", "email": "medikaklinik47@gmail.com", "website_url": "https://medikafarma.co.id"},
    {"name": "HaloMeta Konseling", "city": "Jakarta Selatan", "email": "halo@halometa.com", "website_url": "https://halometa.com"},
    {"name": "Rumah Sunat Surabaya", "city": "Surabaya", "email": "rumahsunat.surabaya@gmail.com", "website_url": "https://rumahsunatsurabaya.com"},
    {"name": "Prime Center Clinics", "city": "Bandung", "email": "info@primecenterclinics.id", "website_url": "https://primecenterclinics.id"},
    {"name": "Klinik Pratama Baitul Ihsan", "city": "Batang", "email": "klinik.baitulihsan@gmail.com", "website_url": "https://klinikbaitulihsan.com"},
    {"name": "Care Physio Paskal 23", "city": "Bandung", "email": "info@care-physio.com", "website_url": "https://care-physio.com"},
    {"name": "Klinik Medika 1 Radio Dalam", "city": "Jakarta Selatan", "email": "medika1radal@gmail.com", "website_url": "https://klinik24jam.com"},
    {"name": "Klinik Rawasari Dokter 24 Jam", "city": "Jakarta Pusat", "email": "klinikrawasari24@gmail.com", "website_url": "https://klinik24jam.com"},
    {"name": "Klinik Graha Mitra Sejahtera", "city": "Bekasi", "email": "grahamitraklinik@yahoo.co.id", "website_url": "https://klinik24.id"},
    {"name": "Klinik Pratama Beth Rapha", "city": "Tangerang", "email": "beth_rapha@yahoo.com", "website_url": ""},
    {"name": "Klinik Pratama dr. Subur Prajitno", "city": "Surabaya", "email": "klinikdrsuburprajitno@yahoo.co.id", "website_url": "https://klinikdrsuburprajitno.com"},
    {"name": "Klinik Utama Sano Medika", "city": "Batam", "email": "sanomedika@yahoo.co.id", "website_url": ""},
    {"name": "Klinik Utama Dunia Medical Centre", "city": "Batam", "email": "dunia.medical@yahoo.com", "website_url": ""},
    {"name": "Klinik Utama St. Elisabeth Sei Lekop", "city": "Batam", "email": "stelisabeth_seilekop@yahoo.com", "website_url": ""},
    {"name": "Rejuvie Aesthetic Clinic", "city": "Badung", "email": "info@rejuvieclinic.com", "website_url": "https://rejuvieclinic.com"},
    {"name": "Wocare Indonesia", "city": "Bogor", "email": "care@wocare.id", "website_url": "https://wocare.id"},
    {"name": "Dental Specialist Balikpapan", "city": "Balikpapan", "email": "hrd.dsbpn@gmail.com", "website_url": "https://dentalspecialistbalikpapan.com"},
]


FREE_EMAIL_DOMAINS = {
    "gmail.com",
    "yahoo.com",
    "yahoo.co.id",
    "ymail.com",
    "hotmail.com",
    "outlook.com",
    "icloud.com",
}


def is_unique_lead(
    name: str,
    email: str,
    seen_emails: set[str],
    seen_names: set[str],
    seen_domains: set[str],
) -> tuple[bool, str]:
    """Pastikan kandidat belum tercatat berdasarkan email, nama klinik, dan domain custom."""
    norm_email = email.strip().lower()
    norm_name = re.sub(r"\s+", " ", name.strip().lower())
    domain = norm_email.split("@", 1)[1] if "@" in norm_email else ""

    if norm_email in seen_emails:
        return False, "duplicate email"
    if norm_name in seen_names:
        return False, "duplicate name"
    if domain and domain not in FREE_EMAIL_DOMAINS and domain in seen_domains:
        return False, f"duplicate domain {domain}"

    seen_emails.add(norm_email)
    seen_names.add(norm_name)
    if domain and domain not in FREE_EMAIL_DOMAINS:
        seen_domains.add(domain)
    return True, ""


def check_mx(email: str) -> bool:
    domain = email.split("@", 1)[1].strip()
    try:
        answers = dns.resolver.resolve(domain, "MX")
        return len(answers) > 0
    except Exception:
        return False


def to_wa_url(raw: str) -> tuple[str, str]:
    """Konversi nomor HP Indonesia menjadi (digits_62, https://wa.me/62...)."""
    if not raw:
        return "", ""
    d = re.sub(r"[^0-9]", "", raw)
    if d.startswith("08"):
        d = "62" + d[1:]
    elif d.startswith("8") and len(d) >= 9:
        d = "62" + d
    if d.startswith("628") and 10 <= len(d) <= 15:
        return d, f"https://wa.me/{d}"
    return "", ""


def inspect_site(url: str, known_phone: str = "") -> tuple[str, str, str, str]:
    """Cek status website riil, sinyal kebutuhan web, dan ekstrak nomor WhatsApp via Scrapling Fetcher."""
    wa_digits, wa_url = to_wa_url(known_phone)
    if not url:
        return "none", "Belum memiliki website resmi atau domain sendiri", wa_digits, wa_url
    try:
        r = Fetcher.get(url, impersonate="chrome", timeout=10, follow_redirects=True)
        status = getattr(r, "status", 0)
        if status >= 400 or status == 0:
            return "broken", f"Website {url} merespons HTTP {status}", wa_digits, wa_url
        html = (r.text or "") if hasattr(r, "text") else ""
        if not html and getattr(r, "body", None):
            html = r.body.decode("utf-8", errors="ignore")

        if not wa_url:
            m = re.search(
                r"(?:wa\.me/|api\.whatsapp\.com/send\?phone=|whatsapp\.com/send\?phone=|tel:)(\+?62[0-9]{8,13}|08[0-9]{8,13})",
                html,
                re.I,
            )
            if m:
                wa_digits, wa_url = to_wa_url(m.group(1))
            if not wa_url:
                visible_text = " ".join(r.css("body *:not(script):not(style)::text").getall())
                id_mobile_re = r"(?<![0-9.])(?:\+62|62|0)[\s\-]*8(?:1[1-9]|2[1-3]|3[1-8]|5[1-9]|7[78]|8[1-9]|9[5-9])[0-9\s\-]{6,12}(?![0-9])"
                for cand in re.findall(id_mobile_re, visible_text):
                    wa_digits, wa_url = to_wa_url(cand)
                    if wa_url:
                        break

        low = html.lower()
        signals = []
        if "wa.me" not in low and "whatsapp" not in low:
            signals.append("belum ada tombol pendaftaran WhatsApp langsung")
        if "viewport" not in low:
            signals.append("belum optimal untuk layar HP (tanpa meta viewport)")
        if not signals:
            signals.append("tampilan web bisa disederhanakan untuk alur pendaftaran pasien")
        return "ok", "; ".join(signals), wa_digits, wa_url
    except Exception as exc:
        return "broken", f"Website {url} tidak dapat diakses ({type(exc).__name__})", wa_digits, wa_url


def main() -> None:
    rows = []
    audit = []
    now_iso = datetime.now(timezone.utc).isoformat()
    seen_emails: set[str] = set()
    seen_names: set[str] = set()
    seen_domains: set[str] = set()

    for c in CANDIDATES:
        email = c["email"].strip().lower()
        if not re.match(r"^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$", email):
            continue
        unique_ok, dup_reason = is_unique_lead(
            c["name"], email, seen_emails, seen_names, seen_domains
        )
        if not unique_ok:
            print(f"[SKIP DUP {dup_reason}] {c['name']} ({email})")
            continue
        mx_ok = check_mx(email)
        if not mx_ok:
            print(f"[SKIP MX] {c['name']} ({email})")
            continue

        web_status, signal, phone_62, wa_url = inspect_site(c["website_url"], c.get("known_phone", ""))
        row = {
            "name": c["name"],
            "city": c["city"],
            "email": email,
            "phone": phone_62,
            "wa_url": wa_url,
            "website_status": web_status,
            "website_url": c["website_url"],
            "signal": signal,
            "mx_verified": "1",
        }
        rows.append(row)
        audit.append({"verified_at": now_iso, "row": row})
        print(f"[OK] {c['name']} | {email} | wa={wa_url or '-'} | web={web_status}")

    OUT_CSV.parent.mkdir(parents=True, exist_ok=True)
    with open(OUT_CSV, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(
            f,
            fieldnames=["name", "city", "email", "phone", "wa_url", "website_status", "website_url", "signal", "mx_verified"],
        )
        writer.writeheader()
        writer.writerows(rows)

    with open(AUDIT_JSONL, "w", encoding="utf-8") as f:
        for item in audit:
            f.write(json.dumps(item, ensure_ascii=False) + "\n")

    wa_count = sum(1 for r in rows if r["wa_url"])
    print(f"\nTotal {len(rows)} lead klinik ({wa_count} punya link WA) disimpan ke {OUT_CSV}")


if __name__ == "__main__":
    main()
