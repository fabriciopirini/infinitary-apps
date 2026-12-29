import { describe, expect, it } from "vitest";
import { activatedApp } from "./appActivations";

// The maintainers' ask on outside request #2122: a Dock click a hidden Chrome
// takes is known by the app macOS says it is about. The line is one
// `lsappinfo listen` printed on macOS 27.3 for a hidden Chrome for Testing 156.
describe("the app a line of lsappinfo is about", () => {
  it("is read from a line macOS printed", () => {
    expect(
      activatedApp(
        'Notification: kLSNotifyApplicationTypeChanged time=+0.000764012s  dataRef={ "ApplicationType"="BackgroundOnly", "ChangeCount"=524, "LSASN"=ASN:0x0-0x442442:, "LSPreviousValue"="Foreground" } affectedASN="Google Chrome for Testing" ASN:0x0-0x442442:  context=0 sessionID=186a2 notificationID=0x104dd4e90',
      ),
    ).toBe("ASN:0x0-0x442442");
  });
});
