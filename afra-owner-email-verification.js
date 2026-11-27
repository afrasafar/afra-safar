(function () {
    "use strict";

    const storageKey = "afra-owner-verification-email";
    const registration = document.getElementById("ownerRegistration");
    const verification = document.getElementById("verify-email");
    const form = document.getElementById("ownerEmailVerifyForm");
    const emailInput = document.getElementById("ownerVerificationEmail");
    const codeInput = document.getElementById("ownerVerificationCode");
    const resend = document.getElementById("resendOwnerEmailCode");
    const back = document.getElementById("backToOwnerSignup");
    const message = document.getElementById("ownerEmailVerifyMessage");
    const heading = document.getElementById("emailVerificationTitle");
    const help = document.getElementById("emailVerificationHelp");
    const controls = [...form.elements, resend, back];

    function pendingEmail(email) {
        try {
            if (email === undefined) return sessionStorage.getItem(storageKey) || "";
            if (email) sessionStorage.setItem(storageKey, email);
            else sessionStorage.removeItem(storageKey);
        } catch {
            // The form also works when browser storage is blocked.
        }
        return "";
    }

    function showMessage(text, type = "") {
        message.textContent = text;
        message.className = "message " + type;
    }

    function showVerification(email) {
        emailInput.value = email;
        registration.hidden = true;
        verification.hidden = false;
        heading.focus();
    }

    function authError(error, isResend = false) {
        if (error?.status === 429 || error?.code?.startsWith("over_")) {
            return "تعداد درخواست‌ها زیاد شده است. کمی بعد دوباره تلاش کن.";
        }
        if (!isResend && (error?.code === "otp_expired" || error?.status === 403)) {
            return "کد نادرست است یا اعتبار آن تمام شده. کد را بررسی کن یا کد جدید بگیر.";
        }
        return isResend
            ? "درخواست ارسال مجدد انجام نشد. ایمیل ثبت‌نام را بررسی کن و دوباره تلاش کن."
            : "تأیید ایمیل انجام نشد. ایمیل و کد را بررسی کن و دوباره تلاش کن.";
    }

    async function runAuthRequest(work, isResend = false) {
        const client = window.afraSupabase;
        if (!client?.auth) {
            showMessage("ارتباط با سرویس تأیید ایمیل برقرار نشد. دوباره تلاش کن.", "error");
            return;
        }

        for (const control of controls) control.disabled = true;
        showMessage(isResend ? "در حال درخواست کد جدید…" : "در حال بررسی کد…", "info");
        try {
            await work(client);
        } catch (error) {
            showMessage(authError(error, isResend), "error");
        } finally {
            for (const control of controls) control.disabled = false;
        }
    }

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (emailInput.disabled) return;
        const email = emailInput.value.trim();
        const token = codeInput.value.trim()
            .replace(/[۰-۹]/g, digit => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
            .replace(/[٠-٩]/g, digit => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
        if (!/^[0-9]{6,10}$/.test(token)) {
            showMessage("کد را با همان تعداد رقم که در ایمیل آمده وارد کن.", "error");
            codeInput.focus();
            return;
        }

        await runAuthRequest(async client => {
            const { data, error } = await client.auth.verifyOtp({ email, token, type: "email" });
            if (error) throw error;

            pendingEmail("");
            codeInput.value = "";
            form.hidden = true;
            resend.parentElement.hidden = true;
            help.hidden = true;
            heading.textContent = "ایمیل تأیید شد";
            try {
                const { profile } = await window.afraOwnerAuth.ensureOwnerProfile(client, data?.user || data?.session?.user);
                if (profile && data?.session) {
                    document.getElementById("ownerAccountLink").textContent = "رفتن به پنل مالک";
                }
                if (!profile) {
                    showMessage("ایمیل تأیید شد. برای این حساب، پروندهٔ مالک پیدا نشد.", "info");
                } else if (profile.approval_status === "approved") {
                    showMessage("حساب مالک فعال است. می‌توانی وارد پنل مالک شوی.", "success");
                } else if (profile.approval_status === "rejected") {
                    showMessage("برای پیگیری وضعیت پروندهٔ مالک با مدیریت افراسفر تماس بگیر.", "info");
                } else {
                    showMessage("پروندهٔ مالک در انتظار تأیید مدیریت افراسفر است.", "success");
                }
            } catch {
                showMessage("ایمیل تأیید شد. برای ادامهٔ تکمیل پرونده از گزینهٔ «ورود به حساب مالک» وارد شو.", "info");
            }
            heading.focus();
        });
    });

    resend.addEventListener("click", async () => {
        if (resend.disabled || !emailInput.reportValidity()) return;
        const email = emailInput.value.trim();
        await runAuthRequest(async client => {
            const { error } = await client.auth.resend({ type: "signup", email });
            if (error) throw error;
            pendingEmail(email);
            codeInput.value = "";
            showMessage("درخواست ارسال کد جدید ثبت شد. ایمیلت را بررسی کن.", "success");
        }, true);
        codeInput.focus();
    });

    document.getElementById("showEmailCode").addEventListener("click", event => {
        event.preventDefault();
        showMessage("");
        showVerification(pendingEmail() || document.getElementById("email").value.trim());
    });

    back.addEventListener("click", () => {
        pendingEmail("");
        if (location.hash === "#verify-email") {
            history.replaceState(history.state, "", location.pathname + location.search);
        }
        codeInput.value = "";
        verification.hidden = true;
        registration.hidden = false;
        document.getElementById("fullName").focus();
    });

    const savedEmail = pendingEmail();
    if (savedEmail || location.hash === "#verify-email") showVerification(savedEmail);

    window.afraOwnerEmailVerification = {
        open(email) {
            pendingEmail(email);
            showVerification(email);
            showMessage("ثبت‌نام انجام شد. کدی را که به ایمیلت فرستاده شده وارد کن.", "success");
        }
    };
})();
