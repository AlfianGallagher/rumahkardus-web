/* Dedicated project pages: read-only views of the existing public catalog. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const slug = document.body.dataset.project;
  const route = window.RKProjectRoutes;
  const projectId = new URLSearchParams(location.search).get("project");
  const en = "en", languages = ["en", "id", "ja"];
  let language = en;
  try { const saved = localStorage.getItem("rk-language"); if (languages.includes(saved)) language = saved; } catch {}
  const T = window.RKProjectTranslations || {};
  const t = key => Object.hasOwn(T, key) ? T[key][languages.indexOf(language)] : key;
  const localized = (row, key) => {
    const translated = language === en ? null : row[key + "_" + language];
    return typeof translated === "string" && translated.trim() ? translated : row[key];
  };
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));
  function url(value) {
    try { const u = new URL(value); return u.protocol === "https:" && !u.username && !u.password ? u.href : ""; }
    catch { return ""; }
  }
  const formatDate = value => {
    const d = new Date(value);
    return value && !isNaN(d.getTime()) ? new Intl.DateTimeFormat({en:"en-US",id:"id-ID",ja:"ja-JP"}[language],{day:"numeric",month:"short",year:"numeric",timeZone:"Asia/Jakarta"}).format(d) : "";
  };
  const platform = g => [g.source_platform, g.target_platform].filter(Boolean).join(" → ");
  let selected = null, options = [], projectState = "loading";
  let releases = [], releaseState = "loading", logs = [], logState = "loading", logMore = false, logLoading = false;
  const pageSize = 12;

  function translateStatic() {
    document.documentElement.lang = language;
    $("site-language").value = language;
    document.querySelectorAll("[data-t]").forEach(el => { el.textContent = t(el.dataset.t); });
  }
  function message(el, key, retry) {
    el.innerHTML = "";
    const text = document.createElement("p");
    text.textContent = t(key);
    el.append(text);
    if (retry) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "btn outline";
      b.textContent = t("Try again");
      b.addEventListener("click", retry);
      el.append(b);
    }
  }
  function setLink(el, link) {
    el.hidden = !link;
    if (link) el.href = link;
    else el.removeAttribute("href");
  }
  function updateHero(g) {
    const title = localized(g,"name") || route.pages[slug].title;
    $("project-title").textContent = title;
    $("crumb-title").textContent = title;
    $("project-status").textContent = t(g.status || "Project");
    $("project-status").hidden = false;
    $("project-platform").textContent = platform(g);
    $("project-code").textContent = g.project_code || "";
    $("project-code").hidden = !g.project_code;
    $("cover-fallback").textContent = title;
    const image = $("project-cover"), src = url(g.cover_url);
    image.alt = title;
    image.hidden = !src || image.dataset.failedSrc === src;
    if (src && image.getAttribute("src") !== src) { delete image.dataset.failedSrc; image.hidden=false; image.src = src; }
    if (!src) image.removeAttribute("src");
    $("cover-fallback").hidden = Boolean(src) && !image.hidden;
    setLink($("hero-repo"),url(g.github_url));
    $("hero-releases").hidden = false;
    $("hero-devlogs").hidden = false;
    // Preserve the static, indexable title/description and canonical in the
    // source. The actual display name comes from the published database.
    document.title = title + " | " + route.pages[slug].label + " — rumahkardus.";
  }
  function renderFacts(g) {
    const items = [
      ["Project ID", g.project_code], ["Status", t(g.status || "")],
      ["Genre", t(g.genre || "")], ["Platform", platform(g)], ["Versi", g.version],
      ["Minimum Android", g.android_version], ["Architecture", g.architecture]
    ];
    $("project-facts").innerHTML = items.map(([k,v]) =>
      '<div class="fact"><dt>'+esc(t(k))+'</dt><dd>'+esc(v || t("Belum dicantumkan"))+'</dd></div>').join("");
    $("about-project").textContent = localized(g,"description") || t("Belum ada deskripsi.");
    const valid = Number.isInteger(g.progress) && g.progress >= 0 && g.progress <= 100;
    $("progress-block").hidden = !valid;
    if (valid) {
      $("progress-meter").value = g.progress;
      $("progress-value").textContent = g.progress+"%";
    }
    const screenshots = (Array.isArray(g.screenshot_urls)?g.screenshot_urls:[]).map(url).filter(Boolean).slice(0,6);
    $("gallery-section").hidden = !screenshots.length;
    $("project-gallery").replaceChildren(...screenshots.map((src,i) => {
      const a=document.createElement("a"); a.href=src; a.target="_blank"; a.rel="noopener noreferrer";
      const im=document.createElement("img"); im.src=src; im.loading="lazy"; im.alt=(localized(g,"name")||"")+" — "+t("Screenshots")+" "+(i+1);
      im.addEventListener("error",()=>{a.classList.add("failed");a.textContent=t("Open image ↗");},{once:true});
      a.append(im); return a;
    }));
  }
  function renderReleases() {
    if (!selected) return;
    const link = url(selected.download_url);
    $("current-release").hidden = !link;
    $("current-version").textContent = selected.version ? t("Version")+" "+selected.version : "";
    setLink($("current-download"),link);
    const el=$("release-list");
    if(releaseState==="loading"){message(el,"Loading…");return;}
    if(releaseState==="error"){message(el,"Release history unavailable.",loadReleases);return;}
    if(!releases.length){message(el,"No releases yet.");return;}
    el.innerHTML = releases.map(r=>{
      const href=url(r.download_url);
      return '<article class="entry"><div class="entry-meta">'+[r.version,t(r.channel||""),formatDate(r.created_at)].filter(Boolean).map(x=>'<span class="chip">'+esc(x)+'</span>').join("")+'</div><h3>'+esc(localized(r,"title")||r.version||t("Releases"))+'</h3>'+(localized(r,"changelog")?'<p class="entry-text">'+esc(localized(r,"changelog"))+'</p>':"")+(href?'<a class="btn outline" href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">'+esc(t("View release ↗"))+'</a>':"")+'</article>';
    }).join("");
  }
  function renderLogs() {
    if(!selected)return;
    const el=$("project-logs"),more=$("log-more");
    more.disabled=logLoading;more.hidden=!logMore;more.textContent=t("Load more updates ↓");
    if(logState==="loading"&&!logs.length){message(el,"Loading…");return;}
    if(logState==="error"&&!logs.length){message(el,"Devlog gagal dimuat. Coba lagi.",()=>loadLogs(false));return;}
    if(!logs.length){message(el,"Belum ada devlog yang dipublikasikan.");return;}
    const opened = new Set([...el.querySelectorAll("details[open]")].map(x=>x.dataset.logId));
    el.innerHTML=logs.map(log=>
      '<details class="entry" data-log-id="'+esc(log.id)+'"'+(opened.has(String(log.id))?" open":"")+'><summary><div><div class="entry-meta">'+[log.version? t("Version")+" "+log.version:"",formatDate(log.created_at)].filter(Boolean).map(x=>'<span class="chip">'+esc(x)+'</span>').join("")+'</div><span class="entry-title">'+esc(localized(log,"title"))+'</span></div></summary><p class="entry-text">'+esc(localized(log,"content"))+'</p></details>'
    ).join("");
    if(logState==="error"){const err=document.createElement("div");err.className="state";message(err,"Devlog gagal dimuat. Coba lagi.",()=>loadLogs(false));el.append(err);}
  }
  function render() {
    translateStatic();
    const state=$("project-state");
    state.hidden=projectState==="ready";
    $("project-content").hidden=projectState!=="ready";
    if(projectState==="loading"){message(state,"Memuat proyek…");return;}
    if(projectState==="error"){message(state,"Katalog gagal dimuat. Periksa koneksi atau muat ulang halaman.",loadProject);return;}
    if(projectState==="multiple"){
      message(state,"Choose a project");
      const links=document.createElement("div"); links.className="link-buttons";
      for(const item of options){
        const a=document.createElement("a");a.href="?project="+encodeURIComponent(String(item.id));a.className="btn outline";a.textContent=localized(item,"name")||item.project_code||route.pages[slug].title;links.append(a);
      }
      state.append(links);return;
    }
    if(projectState==="missing"){message(state,"Project information is not published yet.");return;}
    updateHero(selected); renderFacts(selected); renderReleases(); renderLogs();
  }
  async function loadReleases() {
    releaseState="loading";renderReleases();
    try {
      const {data,error}=await db.from("releases").select("title,version,channel,changelog,download_url,created_at,title_id,title_ja,changelog_id,changelog_ja").eq("project_id",selected.id).eq("published",true).order("created_at",{ascending:false});
      if(error)throw error;
      releases=data||[];releaseState="ready";
    }catch(e){console.warn("Public release history unavailable",e);releaseState="error";}
    renderReleases();
  }
  async function loadLogs(reset) {
    if(logLoading||!selected)return;
    if(reset){logs=[];logMore=false;}
    logLoading=true;logState="loading";renderLogs();
    try {
      const offset=logs.length;
      const {data,error}=await db.from("devlogs").select("id,project_id,title,content,version,created_at,title_id,title_ja,content_id,content_ja").eq("project_id",selected.id).eq("published",true).order("created_at",{ascending:false}).order("id",{ascending:false}).range(offset,offset+pageSize-1);
      if(error)throw error;
      const rows=data||[];
      logs.push(...rows);logMore=rows.length===pageSize;logState="ready";
    }catch(e){console.warn("Public devlogs unavailable",e);logState="error";}
    finally{logLoading=false;renderLogs();}
  }
  async function loadProject() {
    selected=null;options=[];projectState="loading";render();
    try {
      // Do not read draft rows, even with an active developer session.
      const {data,error}=await db.from("projects").select("id,project_code,name,description,genre,source_platform,target_platform,version,status,progress,android_version,architecture,cover_url,screenshot_urls,github_url,download_url,created_at,name_id,name_ja,description_id,description_ja").eq("published",true).order("created_at",{ascending:false});
      if(error)throw error;
      const result=route.resolve(data||[],slug,projectId);
      selected=result.project;options=result.options;
      projectState=selected?"ready":options.length?"multiple":"missing";
      render();
      if(selected)await Promise.all([loadReleases(),loadLogs(true)]);
    }catch(e){console.warn("Public project unavailable",e);projectState="error";render();}
  }
  $("project-cover").addEventListener("error",()=>{const im=$("project-cover");im.dataset.failedSrc=im.getAttribute("src")||"";im.hidden=true;$("cover-fallback").hidden=false;});
  $("site-language").addEventListener("change",()=>{language=$("site-language").value;try{localStorage.setItem("rk-language",language);}catch{} render();});
  $("log-more").addEventListener("click",()=>loadLogs(false));
  render();loadProject();
  if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("../sw.js").catch(e=>console.warn("PWA",e)));
})();
