const API = "https://www.apicountries.com/countries";
const $ = id => document.getElementById(id);
let countries = [];
let limit = 24;
let installPrompt = null;

const regions = {
  Africa: "Afrika",
  Americas: "Amerika",
  Asia: "Asya",
  Europe: "Avrupa",
  Oceania: "Okyanusya",
  Antarctic: "Antarktika",
  Antarctica: "Antarktika",
  Polar: "Kutup bölgeleri",
  "Antarctic Ocean": "Antarktika Okyanusu"
};

const fallbackCountries = [
  { name: "Turkey", alpha2Code: "TR", capital: "Ankara", region: "Asia", population: 84339067 },
  { name: "Japan", alpha2Code: "JP", capital: "Tokyo", region: "Asia", population: 125836021 },
  { name: "Malaysia", alpha2Code: "MY", capital: "Kuala Lumpur", region: "Asia", population: 32365998 },
  { name: "France", alpha2Code: "FR", capital: "Paris", region: "Europe", population: 67391582 },
  { name: "Germany", alpha2Code: "DE", capital: "Berlin", region: "Europe", population: 83240525 },
  { name: "Brazil", alpha2Code: "BR", capital: "Brasilia", region: "Americas", population: 212559417 },
  { name: "Australia", alpha2Code: "AU", capital: "Canberra", region: "Oceania", population: 25687041 },
  { name: "Egypt", alpha2Code: "EG", capital: "Cairo", region: "Africa", population: 102334404 }
];

const namesTR = new Intl.DisplayNames(["tr"], { type: "region" });

function countryName(country) {
  if (/^[A-Z]{2}$/.test(country.alpha2Code || "")) {
    return namesTR.of(country.alpha2Code) || country.name;
  }
  return country.name;
}

function searchText(text) {
  return String(text).toLocaleLowerCase("tr").normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i");
}

function regionGroup(region) {
  return ["Polar", "Antarctic", "Antarctica", "Antarctic Ocean"].includes(region)
    ? "Polar" : region;
}

function element(tag, className, text) {
  const el = document.createElement(tag);
  el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function createCard(country) {
  const col = element("div", "col");
  const card = element("article", "card h-100");
  const image = element("img", "flag");
  image.alt = countryName(country) + " bayrağı";
  image.loading = "lazy";
  image.onerror = () => {
    image.onerror = null;
    image.src = "icons/icon-192.png";
  };
  const code = country.alpha2Code?.toLowerCase();
  image.src = /^[a-z]{2}$/.test(code || "")
    ? "https://flagcdn.com/w320/" + code + ".png"
    : "icons/icon-192.png";

  const body = element("div", "card-body");
  const title = element("h2", "h5 card-title", countryName(country));
  const capital = element("p", "mb-1", "Başkent: " + (country.capital || "Belirtilmemiş"));
  const region = element("p", "mb-1", "Bölge: " + (regions[country.region] || country.region || "Belirtilmemiş"));
  const population = element("p", "mb-0 text-secondary", "Nüfus: " +
    (typeof country.population === "number"
      ? country.population.toLocaleString("tr-TR")
      : "Bilinmiyor"));
  body.append(title, capital, region, population);
  card.append(image, body);
  col.append(card);
  return col;
}

function render() {
  const query = searchText($("search").value.trim());
  const region = $("region").value;
  const list = countries.filter(country => {
    const matchName = searchText(country.name + " " + countryName(country)).includes(query);
    return matchName && (!region || regionGroup(country.region) === region);
  });
  $("cards").replaceChildren(...list.slice(0, limit).map(createCard));
  $("status").textContent = list.length
    ? list.length + " kayıt bulundu."
    : "Sonuç bulunamadı.";
  $("more").hidden = list.length <= limit;
}

async function loadCountries() {
  $("refresh").disabled = true;
  $("status").textContent = "Ülkeler yükleniyor…";
  try {
    const response = await fetch(API);
    if (!response.ok) throw new Error("HTTP " + response.status);
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error("Beklenmeyen veri");
    countries = data
      .filter(country => typeof country.name === "string")
      .sort((a, b) => countryName(a).localeCompare(countryName(b), "tr"));
  } catch (error) {
    console.warn("API erişilemedi, çevrimdışı kayıtlar kullanılıyor:", error);
    countries = fallbackCountries
      .slice()
      .sort((a, b) => countryName(a).localeCompare(countryName(b), "tr"));
    $("status").textContent = "Çevrimdışı örnek kayıtlar gösteriliyor.";
  } finally {
    limit = 24;
    render();
    $("refresh").disabled = false;
  }
}

function resetFilter() {
  limit = 24;
  render();
}

$("search").addEventListener("input", resetFilter);
$("region").addEventListener("change", resetFilter);
$("more").addEventListener("click", () => {
  limit += 24;
  render();
});
$("refresh").addEventListener("click", loadCountries);

function connection() {
  $("connection").textContent = navigator.onLine ? "Ağ bağlantısı var" : "Çevrimdışı";
}
window.addEventListener("online", connection);
window.addEventListener("offline", connection);
connection();

function showInstallInfo(message) {
  $("installInfo").textContent = message;
  $("installInfo").hidden = false;
}

function markInstalled() {
  installPrompt = null;
  $("install").textContent = "✓ TravelGo yüklendi";
  $("install").disabled = true;
  showInstallInfo("Uygulamayı ayrı bir pencere olarak kullanabilirsin.");
}

if (window.matchMedia("(display-mode: standalone)").matches) {
  markInstalled();
}

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  installPrompt = event;
  $("install").disabled = false;
  $("install").textContent = "⬇ Masaüstüne yükle";
  showInstallInfo("TravelGo yüklenmeye hazır. Yükleme düğmesine bas.");
});

$("install").addEventListener("click", async () => {
  if (!installPrompt) {
    showInstallInfo(
      "Chrome/Edge menüsünden uygulama yükleme seçeneğini kontrol et. " +
      "Yüklenmiyorsa localhost/HTTPS, manifest, ikonlar ve güvenilir işaretleri doğrula."
    );
    return;
  }
  const prompt = installPrompt;
  installPrompt = null;
  try {
    await prompt.prompt();
    const choice = await prompt.userChoice;
    if (choice.outcome === "dismissed") {
      showInstallInfo("Yükleme iptal edildi. Tarayıcı menüsünden tekrar deneyebilirsin.");
    }
  } catch (error) {
    console.error(error);
    showInstallInfo("Kurulum açılamadı. Tarayıcının uygulama menüsünü dene.");
  }
});

window.addEventListener("appinstalled", markInstalled);

async function start() {
  if ("serviceWorker" in navigator) {
    try {
      await navigator.serviceWorker.register("./sw.js");
      await Promise.race([
        navigator.serviceWorker.ready,
        new Promise(resolve => setTimeout(resolve, 4000))
      ]);
      if (!navigator.serviceWorker.controller) {
        await new Promise(resolve => {
          const timer = setTimeout(resolve, 1000);
          navigator.serviceWorker.addEventListener("controllerchange", () => {
            clearTimeout(timer);
            resolve();
          }, { once: true });
        });
      }
    } catch (error) {
      console.warn("Service Worker:", error);
    }
  }
  await loadCountries();
}

start();
