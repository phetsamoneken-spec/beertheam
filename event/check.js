import {connect, disconnect, expressEnabled, passwordEnabled} from "./sheets.js?v=8.0.1";
const output = document.querySelector("output");
const retry = document.querySelector("button");
function show(state, text) {
  output.dataset.state = state;
  output.textContent = text;
}
async function verify() {
  retry.disabled = true;
  show("waiting", "ກຳລັງເຊື່ອມຕໍ່…");
  try {
    await connect();
    if (passwordEnabled() && expressEnabled())
      show("ready", "ເຊື່ອມຕໍ່ Apps Script V8 ສຳເລັດ");
    else if (passwordEnabled())
      show("legacy", "ພົບ Apps Script V7. ກະລຸນາອັບເດດ Web app ເປັນ V8 ເພື່ອໃຊ້ການສະແກນອອບລາຍ.");
    else
      show("legacy", "Apps Script ຕອບກັບແລ້ວ ແຕ່ຍັງບໍ່ຮອງຮັບການເຂົ້າລະບົບລຸ້ນນີ້.");
  } catch {
    show("error", "ເຊື່ອມຕໍ່ບໍ່ໄດ້. ກວດອິນເຕີເນັດ ແລະ ໃຫ້ Admin ກວດລິ້ງ /exec ກັບສິດຂອງ Web app.");
  } finally {
    disconnect();
    retry.disabled = false;
  }
}
retry.onclick = verify;
verify();
