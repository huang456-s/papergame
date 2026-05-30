import localforage from "localforage";

export interface UserSettings {
  selectedModel: string;
  apiKeys: Record<string, string>;
}

const store = localforage.createInstance({ name: "paper2galgame" });

export const getUserSettings = async (): Promise<UserSettings> => {
  const settings = await store.getItem<UserSettings>("userSettings");
  return settings || { selectedModel: "qwen-vl-siliconflow", apiKeys: {} };
};

export const saveUserSettings = async (settings: UserSettings): Promise<void> => {
  await store.setItem("userSettings", settings);
};
