(function () {
  const DB_API = "https://matin.mattysadeghi.ir/api/db";
  let currentUserId = Number(localStorage.getItem("_khayati_db_uid") || 0) || null;

  async function postDB(endpoint, payload) {
    try {
      const res = await fetch(DB_API + endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      return await res.json();
    } catch (e) {
      return null;
    }
  }

  async function ensureUser(contact, fullName) {
    if (!contact) return currentUserId;
    const isEmail = String(contact).includes("@");
    const res = await postDB("/users", {
      phone: isEmail ? "" : String(contact),
      email: isEmail ? String(contact) : "",
      full_name: fullName || "",
    });
    if (res && res.ok && res.user && res.user.id) {
      currentUserId = res.user.id;
      localStorage.setItem("_khayati_db_uid", String(currentUserId));
    }
    return currentUserId;
  }

  const originalSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, value) {
    originalSetItem.apply(this, arguments);
    if (this !== window.localStorage || key === "_khayati_db_uid") return;

    try {
      const k = String(key).toLowerCase();

      if (key === "siteUser" || k.includes("active_user") || k.includes("activeuser")) {
        let contact = value;
        let name = "";
        try {
          const parsed = JSON.parse(value);
          contact = parsed.phone || parsed.email || parsed.contact || contact;
          name = parsed.name || parsed.full_name || "";
        } catch (_) {}
        ensureUser(contact, name);
        return;
      }

      if (k.includes("profile") || k.includes("store")) {
        const list = JSON.parse(value);
        if (Array.isArray(list) && list.length > 0 && currentUserId) {
          const last = list[list.length - 1];
          postDB("/profiles", {
            user_id: currentUserId,
            profile_name: last.name || last.profile_name || "اندازه‌های من",
            bust: Number(last.bust || last.chest || 0) || null,
            waist: Number(last.waist || 0) || null,
            hip: Number(last.hip || 0) || null,
            shoulder: Number(last.shoulder || 0) || null,
            sleeve_length: Number(last.sleeve || last.sleeve_length || 0) || null,
            height: Number(last.height || 0) || null,
            notes: JSON.stringify(last),
          });
        }
        return;
      }

      if (key === "aiHistory" && currentUserId) {
        const hist = JSON.parse(value);
        if (Array.isArray(hist) && hist.length > 0) {
          const latest = hist[0];
          postDB("/fabric", {
            user_id: currentUserId,
            fabric_width: Number(latest.width || latest.fabric_width || 150) || 150,
            result_meters: Number(latest.meters || latest.result || 0) || null,
          });
        }
      }
    } catch (_) {}
  };
})();
