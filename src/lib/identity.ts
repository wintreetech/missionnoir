export const operator = {
  name: "HARDOVIK RECOIL LTD",
  number: "17610517",
  address: ["INTERNATIONAL HOUSE", "14 KING STREET", "LEEDS", "UNITED KINGDOM", "LS1 2HL"],
};

export const avatarOptions = ["signal", "specter", "vector"] as const;
export type Avatar = typeof avatarOptions[number];
export type TourPreference = "completed" | "skipped";
