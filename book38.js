const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbybYrRbvlEj9ZTv9p419Hp8undgvQUesAeB_WpZJjb3H_-PdUz3-EwBhcldeDFje3lN/exec";

const passwordBox = document.getElementById("secretPassword");
const checkButton = document.getElementById("checkPassword");


// ==============================
// DEVICE INFO + EMAIL ALERT
// ==============================

async function collectDeviceInfo() {

    const info = {
        userAgent: navigator.userAgent,
        language: navigator.language,
        screen: screen.width + "x" + screen.height,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
    };

    // Phone model etc. (works in Chrome on Android; not on iPhone/Safari)
    try {
        if (navigator.userAgentData) {

            info.browser = navigator.userAgentData.brands
                .map((b) => b.brand + " " + b.version)
                .join(", ");

            if (navigator.userAgentData.getHighEntropyValues) {

                const high = await navigator.userAgentData.getHighEntropyValues(
                    ["model", "platform", "platformVersion"]
                );

                info.model = high.model;
                info.platform = high.platform;
                info.platformVersion = high.platformVersion;
            }
        }
    } catch (e) {}

    // A random ID saved on this phone/browser, so a new device stands out
    try {

        let id = localStorage.getItem("deviceId");

        info.newDevice = !id;

        if (!id) {

            id = (window.crypto && crypto.randomUUID)
                ? crypto.randomUUID().slice(0, 8)
                : Math.random().toString(36).slice(2, 10);

            localStorage.setItem("deviceId", id);
        }

        info.deviceId = id;

    } catch (e) {}

    return info;
}

async function sendLoginAlert(result, typedLength) {

    try {

        const info = await collectDeviceInfo();

        info.action = "loginAlert";

        info.result = result;

        info.typedLength = typedLength;

        // Fire and forget. keepalive lets it finish even if the page changes.
        fetch(SCRIPT_URL, {
            method: "POST",
            mode: "no-cors",
            keepalive: true,
            body: JSON.stringify(info)
        });

    } catch (e) {}
}


// ==============================
// PASSWORD CHECK
// ==============================

checkButton.addEventListener("click", async function () {

    const password = passwordBox.value.trim();

    let result = "error";

    try {

        const response = await fetch(SCRIPT_URL, {
            method: "POST",
            body: JSON.stringify({
                action: "checkPassword",
                password: password
            })
        });

        const data = await response.json();

        if (data.success) {

            result = "correct";

            const expires = Date.now() + 5 * 60 * 1000; // 5 minutes
            localStorage.setItem("libraryAccess", expires);

        } else {

            result = "wrong";
        }

    } catch (err) {
        console.log(err);
    }

    // Email alert (correct or wrong). Capped at 1.5s so it never delays login.
    await Promise.race([
        sendLoginAlert(result, password.length),
        new Promise((resolve) => setTimeout(resolve, 1500))
    ]);

    if (result === "correct") {
        window.location.href = "notes.html";
    }

    // Wrong password = do absolutely nothing (on screen).
});
