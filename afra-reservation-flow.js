(() => {
  "use strict";

  function openCheckout({code, phone, title, checkIn, checkOut, guests}) {
    const checkout = new URL("payment.html", location.href);
    try {
      sessionStorage.setItem("afra-checkout-handoff", JSON.stringify({
        code, phone, title, checkIn, checkOut, guests, at: Date.now()
      }));
    } catch (_) {
      // A fragment can prefill the tracking code without putting the phone in a URL.
      checkout.hash = new URLSearchParams({code});
    }
    location.assign(checkout.href);
  }

  window.AfraReservationFlow = Object.freeze({openCheckout});
})();
