<div align="center">

# 🕌 i-Qada

**Never lose count of your missed prayers.**

An application for tracking and calculating missed (qada') prayers.

![Award](https://img.shields.io/badge/Original%20UTHM%20Diploma%20FYP-Silver%20Award-C0C0C0?logo=awesomelists&logoColor=white)
![Level](https://img.shields.io/badge/Diploma-Final%20Year%20Project-1f6feb)
![University](https://img.shields.io/badge/UTHM-Universiti%20Tun%20Hussein%20Onn%20Malaysia-0a7d3b)

</div>

---

## 🌙 About

**i-Qada** is an application that **tracks and calculates missed prayers**. Its goal is to help a person keep an accurate record of the prayers they need to make up (qada'), instead of relying on memory.

## Web version

This repository contains a **new web version** of i-Qada. It is not the source code of the original award-winning diploma project, which is not included here.

It is plain HTML, CSS and JavaScript with no dependencies and no build step.

- **Calculator:** enter the first and last day of a missed period, and any days to exclude. The inclusive day count minus those days is added to each of the five daily prayers after you preview it.
- **Tracker:** remaining Subuh, Zohor, Asar, Maghrib and Isyak, with buttons to log one made up or add one missed, undo for the last action, and the total.
- **Storage:** saved in your browser (`localStorage`), with JSON export and import and a confirmed reset.
- **Estimate:** a finish date based on how many prayers you make up per day.

The numbers are only arithmetic; ask a qualified teacher about your individual obligations.

## Run

The app uses ES modules, so serve the folder over HTTP (opening `index.html` as a file will not work):

```sh
python -m http.server 8000
```

Then open <http://localhost:8000>.

## Test

With Node.js 22.12 or newer:

```sh
node --test
```

## 🏆 Recognition

The original i-Qada was developed as a **Diploma Final Year Project** at **Universiti Tun Hussein Onn Malaysia (UTHM)** and was awarded a **🥈 Silver Award**. The award belongs to that original project, not to this web version.

---

<div align="center">

*i-Qada: an application that tracks and calculates missed prayers.*

</div>
