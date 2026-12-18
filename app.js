const defaultProfiles = [
 { name: "Main Blog & Shorts", watermark: "@YourChannel", blogUrl: "https://blogspot.com", subfolder: 
"BlogVideos" }
];
function getProfiles() {
 return JSON.parse(localStorage.getItem("cs_profiles") || JSON.stringify(defaultProfiles));
}
function getActiveProfile() {
 const profiles = getProfiles();
 const idx = parseInt(localStorage.getItem("cs_active_idx") || "0");
 return profiles[idx] || profiles[0];
}
function renderProfileDropdown() {
 const profiles = getProfiles();
 const sel = document.getElementById("activeProfileSelect");
 const activeIdx = parseInt(localStorage.getItem("cs_active_idx") || "0");
 sel.innerHTML = profiles.map((p, i) => `<option value="${i}" ${i === activeIdx ? "selected" : ""}>$
{p.name}</option>`).join("");
 document.getElementById("geminiKeyInput").value = localStorage.getItem("cs_gemini_key") || "";
 const listDiv = document.getElementById("savedProfilesList");
 listDiv.innerHTML = profiles.map((p, i) => `
 <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-
bottom:1px solid var(--border);">
 <div><strong>${p.name}</strong><br><small style="color:var(--muted)">${p.watermark} • ${p.subfolder}</
small></div>
 ${i > 0 ? `<button type="button" class="secondary" style="width:auto; padding:6px 10px; margin:0;" 
onclick="deleteProfile(${i})">Delete</button>` : ""}
 </div>
 `).join("");
}
function switchProfile() {
 localStorage.setItem("cs_active_idx", document.getElementById("activeProfileSelect").value);
}
function saveGlobalSettings() {
 localStorage.setItem("cs_gemini_key", document.getElementById("geminiKeyInput").value.trim());
}
function saveChannelProfile() {
 const name = document.getElementById("profName").value.trim();
 if (!name) return alert("Enter a channel name.");
 const profiles = getProfiles();
 profiles.push({
 name,
 watermark: document.getElementById("profWatermark").value.trim() || "@Channel",
 blogUrl: document.getElementById("profBlogUrl").value.trim() || "",
 subfolder: document.getElementById("profSubfolder").value.trim() || "AutoClips"
 });
 localStorage.setItem("cs_profiles", JSON.stringify(profiles));
 localStorage.setItem("cs_active_idx", profiles.length - 1);
 document.getElementById("profName").value = "";
 renderProfileDropdown();
 alert("Channel preset saved!");
}
function deleteProfile(idx) {
 const profiles = getProfiles();
 profiles.splice(idx, 1);
 localStorage.setItem("cs_profiles", JSON.stringify(profiles));
 localStorage.setItem("cs_active_idx", "0");
 renderProfileDropdown();
}
function openTab(tabId, btn) {
 document.querySelectorAll(".tab-content").forEach(el => el.classList.remove("active"));
 document.querySelectorAll("nav button").forEach(el => el.classList.remove("active"));
 document.getElementById(tabId).classList.add("active");
 btn.classList.add("active");
} function copyText(elId) {
 navigator.clipboard.writeText(document.getElementById(elId).innerText);
 alert("Copied to clipboard!");
}
async function callGemini(promptText) {
 const key = localStorage.getItem("cs_gemini_key");
 if (!key) {
 alert("Please paste your free Gemini API Key in the Channels tab first.");
 throw new Error("No API key");
 }
 const models = ["gemini-3.5-flash-lite", "gemini-3.5-flash", "gemini-3-flash-preview"];
 const host = "https://generativelanguage.googleapis.com/v1beta/models/";
 for (const m of models) {
 const res = await fetch(`${host}${m}:generateContent?key=${key}`, {
 method: "POST",
 headers: { "Content-Type": "application/json" },
 body: JSON.stringify({ contents: [{ parts: [{ text: promptText }] }] })
 });
 if (res.ok) {
 const data = await res.json();
 return data.candidates[0].content.parts[0].text;
 }
 }
 throw new Error("Gemini API request failed. Check your key.");
}
async function generateBlogPost() {
 const topic = document.getElementById("blogTopic").value.trim();
 const len = document.getElementById("blogLength").value;
 if (!topic) return alert("Enter a topic first.");
 document.getElementById("blogOutputArea").style.display = "block";
 document.getElementById("blogMetaOut").innerText = "Generating SEO post...";
 document.getElementById("blogHtmlOut").innerText = "Writing HTML...";
 const prompt = `Write an engaging, SEO-optimized Blogger post (~${len} words) about: ${topic}.
First output:
TITLE: <SEO Title>
META: <150-char search description>
===HTML===
<Clean semantic HTML using <h2>, <h3>, <p>, and <ul> tags only, no <html> or <body> wrapper tags>`;
 const out = await callGemini(prompt);
 const parts = out.split("===HTML===");
 document.getElementById("blogMetaOut").innerText = parts[0].trim();
 document.getElementById("blogHtmlOut").innerText = (parts[1] || out).trim();
}
async function generatePinterestPin() {
 const src = document.getElementById("pinSourceText").value.trim();
 if (!src) return alert("Paste your blog text or topic first.");
 const prof = getActiveProfile();
 document.getElementById("pinResultArea").style.display = "block";
 document.getElementById("pinSeoOut").innerText = "Generating Pin headline & SEO...";
 const prompt = `Based on this content, generate a viral Pinterest Pin package:
HEADLINE: <Short punchy 5-to-8 word headline for the Pin image>
SUBHEAD: <10-to-14 word supporting subtitle>
TITLE: <Pinterest SEO Title under 90 chars>
DESCRIPTION: <2-sentence keyword-rich Pinterest description with 5 hashtags>
Content: ${src.slice(0, 3000)}`;
 const out = await callGemini(prompt);
 document.getElementById("pinSeoOut").innerText = out.trim();
 const headline = (out.match(/HEADLINE:\s*(.+)/i) || ["", "Essential Guide"])[1].trim();
 const subhead = (out.match(/SUBHEAD:\s*(.+)/i) || ["", "Read the full breakdown on our blog"])[1].trim();
 drawPinCanvas(headline.toUpperCase(), subhead, prof.blogUrl || prof.watermark);
}
function drawPinCanvas(headline, subhead, footerUrl) {
 const canvas = document.getElementById("pinCanvas");
 const ctx = canvas.getContext("2d");
 const theme = document.getElementById("pinTheme").value;
 const themes = { darkGold: { bg1: "#090d16", bg2: "#1e293b", accent: "#facc15", text: "#ffffff", sub: "#cbd5e1" },
 cleanMedical: { bg1: "#f0fdfa", bg2: "#ccfbf1", accent: "#0d9488", text: "#0f172a", sub: "#334155" },
 boldSunset: { bg1: "#fffbeb", bg2: "#fef3c7", accent: "#d97706", text: "#1c1917", sub: "#44403c" }
 };
 const t = themes[theme];
 const grad = ctx.createLinearGradient(0, 0, 1000, 1500);
 grad.addColorStop(0, t.bg1);
 grad.addColorStop(1, t.bg2);
 ctx.fillStyle = grad;
 ctx.fillRect(0, 0, 1000, 1500);
 ctx.strokeStyle = t.accent;
 ctx.lineWidth = 14;
 ctx.strokeRect(55, 55, 890, 1390);
 ctx.fillStyle = t.accent;
 ctx.fillRect(350, 150, 300, 12);
 ctx.fillStyle = t.text;
 ctx.font = "bold 76px sans-serif";
 ctx.textAlign = "center";
 wrapCanvasText(ctx, headline, 500, 420, 800, 94);
 ctx.fillStyle = t.sub;
 ctx.font = "42px sans-serif";
 wrapCanvasText(ctx, subhead, 500, 960, 780, 58);
 ctx.fillStyle = t.accent;
 ctx.fillRect(200, 1260, 600, 84);
 ctx.fillStyle = theme === "darkGold" ? "#090d16" : "#ffffff";
 ctx.font = "bold 34px sans-serif";
 ctx.fillText(footerUrl || "READ FULL ARTICLE", 500, 1314);
}
function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
 const words = text.split(" ");
 let line = "";
 for (let n = 0; n < words.length; n++) {
 const testLine = line + words[n] + " ";
 if (ctx.measureText(testLine).width > maxWidth && n > 0) {
 ctx.fillText(line.trim(), x, y);
 line = words[n] + " ";
 y += lineHeight;
 } else {
 line = testLine;
 }
 }
 ctx.fillText(line.trim(), x, y);
}
function downloadPin() {
 const link = document.createElement("a");
 link.download = `pinterest_pin_${Date.now()}.png`;
 link.href = document.getElementById("pinCanvas").toDataURL("image/png");
 link.click();
}
async function prepareYouTubeJob() {
 const src = document.getElementById("ytSourceInput").value.trim();
 if (!src) return alert("Enter a blog URL or text.");
 const prof = getActiveProfile();
 const fmt = document.getElementById("ytFormat").value;
 const wordCount = fmt === "9:16" ? "135 to 150 words (under 55s)" : "420 to 480 words (~3 mins)";
 document.getElementById("ytResultArea").style.display = "block";
 document.getElementById("ytSeoOut").innerText = "Writing YouTube Title, Description & Tags...";
 document.getElementById("ytScriptOut").innerText = "Generating narration script...";
 const prompt = `Create a YouTube upload package from this content:
1. TITLE: <Curiosity-driven YouTube title under 70 chars>
2. DESCRIPTION: <2 short paragraphs + CTA to check full post at ${prof.blogUrl}>
3. HASHTAGS: <5 hashtags including ${fmt === "9:16" ? "#Shorts" : ""}>
4. TAGS: <15 comma-separated SEO tags>
===SCRIPT===
<Plain spoken English narration script (${wordCount}). Strong 1-sentence hook. No markdown, no bullet 
points, no stage directions.> Content: ${src.slice(0, 5000)}`;
 const out = await callGemini(prompt);
 const parts = out.split("===SCRIPT===");
 document.getElementById("ytSeoOut").innerText = parts[0].trim();
 document.getElementById("ytScriptOut").innerText =
 `WATERMARK: ${prof.watermark}\nSTYLE: Mode ${document.getElementById("ytStyle").value}\nFORMAT: ${fmt}
\nVOICE: ${document.getElementById("ytVoice").value}\nBAR: ${document.getElementById("ytBarColor").value}
\n\n${(parts[1] || "").trim()}`;
}
async function generateClipConfig() {
 const prof = getActiveProfile();
 const rules = document.getElementById("clipRules").value.trim();
 const maxDur = document.getElementById("clipMaxDur").value;
 const drivePath = document.getElementById("clipDrivePath").value.trim();
 document.getElementById("clipResultArea").style.display = "block";
 document.getElementById("clipOut").innerText = "Generating compliant campaign captions...";
 const prompt = `Generate 3 compliant viral social media captions + hashtags for channel "${prof.name}" ($
{prof.watermark}) following these strict campaign rules: ${rules || "Keep engaging and clean"}.`;
 const captions = await callGemini(prompt);
 document.getElementById("clipOut").innerText =
 `CHANNEL: ${prof.name}\nWATERMARK: ${prof.watermark}\nOUTPUT SUBFOLDER: AutoClips/${prof.subfolder}
\nSOURCE: ${drivePath}\nMAX DURATION: ${maxDur}s\n\n=== CAMPAIGN CAPTIONS ===\n${captions.trim()}`;
}
renderProfileDropdown();
