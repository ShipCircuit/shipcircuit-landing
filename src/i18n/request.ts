import { getRequestConfig } from "next-intl/server";
import { brand, injectBrand } from "@brand";
import messages from "../../messages/en.json";
import { pseudoLocalize } from "./pseudo";

// English only for now. A language is added with a messages file and a [locale]
// segment; nothing else holds text.
export const LOCALE = "en";

// PSEUDO_LOCALE=1 lengthens every message by about 30% to check layouts for longer languages.
const source =
  process.env.PSEUDO_LOCALE === "1" ? pseudoLocalize(messages) : messages;
const brandedMessages = injectBrand(source, brand.name);

export default getRequestConfig(async () => ({
  locale: LOCALE,
  messages: brandedMessages,
}));
