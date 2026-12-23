/** 結果表示前に入力する受験者情報。検証はブラウザとサーバーの両方で使う */
export interface Respondent {
  company: string;
  email: string;
  name: string;
}

export type RespondentErrors = Partial<Record<keyof Respondent, string>>;

const MAX_LENGTH: Record<keyof Respondent, number> = { company: 100, email: 254, name: 60 };

/** 会社アドレスとして受け付けないフリーメール・携帯キャリア・プロバイダメール */
const PERSONAL_EMAIL_DOMAINS = [
  "gmail.com",
  "googlemail.com",
  "yahoo.co.jp",
  "yahoo.ne.jp",
  "yahoo.com",
  "ymail.ne.jp",
  "ymail.com",
  "outlook.com",
  "outlook.jp",
  "hotmail.com",
  "hotmail.co.jp",
  "live.com",
  "live.jp",
  "msn.com",
  "icloud.com",
  "me.com",
  "mac.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
  "docomo.ne.jp",
  "ezweb.ne.jp",
  "au.com",
  "softbank.ne.jp",
  "i.softbank.jp",
  "vodafone.ne.jp",
  "ymobile.ne.jp",
  "rakumail.jp",
  "nifty.com",
  "biglobe.ne.jp",
  "ocn.ne.jp",
  "so-net.ne.jp",
];

export function isPersonalEmail(email: string): boolean {
  const domain = email.split("@").pop()?.toLowerCase() ?? "";
  return PERSONAL_EMAIL_DOMAINS.includes(domain);
}

/** 前後の空白・制御文字を除き、メールアドレスは半角小文字にそろえる */
export function normalizeRespondent(input: unknown): Respondent {
  const src = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const text = (v: unknown) =>
    typeof v === "string"
      ? v
          .replace(/[\u0000-\u001f\u007f]/g, " ")
          .replace(/\s+/g, " ")
          .trim()
      : "";
  return {
    company: text(src.company),
    email: text(src.email).normalize("NFKC").toLowerCase(),
    name: text(src.name),
  };
}

export function validateRespondent(r: Respondent): RespondentErrors {
  const errors: RespondentErrors = {};
  if (!r.company) errors.company = "会社名を入力してください";
  else if (r.company.length > MAX_LENGTH.company) errors.company = `会社名は${MAX_LENGTH.company}文字以内で入力してください`;

  if (!r.email) errors.email = "メールアドレスを入力してください";
  else if (r.email.length > MAX_LENGTH.email || !/^[a-z0-9._%+'-]+@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(r.email))
    errors.email = "メールアドレスの形式を確認してください";
  else if (isPersonalEmail(r.email)) errors.email = "会社のメールアドレスを入力してください（フリーメールは利用できません）";

  if (!r.name) errors.name = "氏名を入力してください";
  else if (r.name.length > MAX_LENGTH.name) errors.name = `氏名は${MAX_LENGTH.name}文字以内で入力してください`;
  return errors;
}
