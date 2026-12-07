/* rumahkardus. Release Manager v1.0.0 */
(() => {
  'use strict';
  const worker = 'https://rumahkardus-uploader.alfianrizqial.workers.dev';
  const maxSize = 95000000;
  const form = document.getElementById('projectForm');
  if (!form) return;
  const download = form.elements.namedItem('download_url');
  const code = form.elements.namedItem('project_code');
  const version = form.elements.namedItem('version');
  if (!download || !code || !version) return;

  const panel = document.createElement('section');
  panel.className = 'full';
  panel.style.cssText = 'border:1px solid var(--line);border-radius:12px;padding:14px;background:var(--cream);margin:3px 0;min-width:0';
  panel.innerHTML = `
    <h3 style="font-size:18px">📦 Release Manager</h3>
    <p class="hint">Upload an authorized APK, ZIP or EXE to GitHub Releases. Maximum 95 MB.</p>
    <label>Release file<input id="rkReleaseFile" type="file" accept=".apk,.zip,.exe"></label>
    <div class="actions"><button class="primary" type="button" id="rkReleaseUpload">Upload &amp; Publish Release</button></div>
    <progress id="rkReleaseProgress" max="100" value="0" hidden style="width:100%;margin-top:12px;accent-color:var(--ink)"></progress>
    <p id="rkReleaseStatus" class="hint" role="status" aria-live="polite" style="margin:8px 0 0;overflow-wrap:anywhere"></p>
  `;
  download.closest('label').after(panel);
  const fileInput = panel.querySelector('#rkReleaseFile');
  const upload = panel.querySelector('#rkReleaseUpload');
  const progress = panel.querySelector('#rkReleaseProgress');
  const status = panel.querySelector('#rkReleaseStatus');
  function reset() {
    fileInput.value = '';
    progress.hidden = true;
    progress.value = 0;
    status.textContent = '';
  }
  form.addEventListener('reset', reset);
  fileInput.addEventListener('change', () => {
    progress.hidden = true;
    progress.value = 0;
    const f = fileInput.files[0];
    status.textContent = f ? `${f.name} · ${(f.size / 1000000).toFixed(2)} MB` : '';
  });

  function send(file, tag, token) {
    return new Promise((resolve, reject) => {
      const url = new URL('/upload', worker);
      url.searchParams.set('tag', tag);
      url.searchParams.set('filename', file.name);
      const xhr = new XMLHttpRequest();
      xhr.upload.addEventListener('progress', event => {
        if (event.lengthComputable) {
          const pct = Math.round(event.loaded / event.total * 100);
          progress.value = pct;
          status.textContent = pct === 100 ? 'File sent. Waiting for GitHub to publish…' : `Uploading… ${pct}%`;
        }
      });
      xhr.open('POST', url.href);
      xhr.timeout = 15 * 60 * 1000;
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.setRequestHeader('Content-Type', 'application/octet-stream');
      xhr.setRequestHeader('X-File-Size', String(file.size));
      xhr.onload = () => {
        let result;
        try { result = JSON.parse(xhr.responseText); } catch { reject(new Error(`Unexpected Worker response (HTTP ${xhr.status})`)); return; }
        if (xhr.status < 200 || xhr.status >= 300 || !result.success) {
          const detail = result.github_status ? ` · GitHub HTTP ${result.github_status}` : '';
          const draft = result.draft_id ? ` · Draft ID ${result.draft_id}` : '';
          reject(new Error(`${result.error || 'Upload failed'} (HTTP ${xhr.status})${detail}${draft}`));
          return;
        }
        resolve(result);
      };
      xhr.onerror = () => reject(new Error('Network or CORS error. Check Worker deployment and GitHub Releases before retrying.'));
      xhr.ontimeout = () => reject(new Error('Upload timed out. Check GitHub Releases before retrying.'));
      xhr.onabort = () => reject(new Error('Upload aborted. Check GitHub Releases before retrying.'));
      xhr.send(file);
    });
  }

  upload.addEventListener('click', () => task(async () => {
    try {
      if (!adminId) throw new Error('Admin login required.');
      const f = fileInput.files[0];
      if (!f) throw new Error('Choose a release file first.');
      if (!/^[a-zA-Z0-9._-]{1,180}\.(apk|zip|exe)$/i.test(f.name)) throw new Error('Rename the file using letters, numbers, dots, underscores or hyphens only.');
      if (f.size <= 0 || f.size > maxSize) throw new Error('File must be between 1 byte and 95 MB.');
      const project = code.value.trim();
      const ver = version.value.trim();
      if (!project || !ver) throw new Error('Fill in Project code and Version first.');
      const tag = `${project}-${ver}`;
      if (!/^[a-zA-Z0-9._-]{1,100}$/.test(tag)) throw new Error('Use letters, numbers, dots, underscores or hyphens for code and version.');
      if (!confirm(`Publish ${f.name} publicly on GitHub as ${tag}? Only upload files you are authorized to distribute.`)) return;
      const selectedId = projectId;
      const uploaderId = adminId;
      const { data, error } = await db.auth.getSession();
      if (error || !data?.session?.access_token) throw new Error('Session expired. Sign in again.');
      if (adminId !== uploaderId || data.session.user.id !== uploaderId) throw new Error('Admin session changed. Sign in again.');
      fileInput.disabled = true;
      progress.value = 0;
      progress.hidden = false;
      status.textContent = 'Connecting to Release Manager…';
      const result = await send(f, tag, data.session.access_token);
      const link = new URL(result.download_url);
      if (link.origin !== 'https://github.com' || !link.pathname.startsWith('/AlfianGallagher/rumahkardus-releases/releases/download/')) throw new Error('Unexpected download URL. Check GitHub Releases.');
      progress.value = 100;
      if (adminId !== uploaderId || selectedId !== projectId || project !== code.value.trim() || ver !== version.value.trim()) {
        status.textContent = `Release published, but project or session changed. Copy the URL manually: ${link.href}`;
        say('Release published. Project changed; download URL was not overwritten.','ok');
        return;
      }
      download.value = link.href;
      status.textContent = 'Release published! Click Save project to save the download URL.';
      say('Upload successful. Save project to update the catalog.','ok');
      fileInput.value = '';
    } catch (error) {
      status.textContent = error?.message || String(error);
      throw error;
    } finally {
      fileInput.disabled = false;
    }
  }));
})();
