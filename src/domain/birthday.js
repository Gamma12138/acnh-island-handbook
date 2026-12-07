export const birthdayStorageKey =
  "acnh-island-handbook:player-birthday:v1";

export function daysInMonth(month, year = 2024) {
  return new Date(year, month, 0).getDate();
}

export function isValidBirthday(month, day) {
  const normalizedMonth = Number(month);
  const normalizedDay = Number(day);
  return (
    Number.isInteger(normalizedMonth) &&
    normalizedMonth >= 1 &&
    normalizedMonth <= 12 &&
    Number.isInteger(normalizedDay) &&
    normalizedDay >= 1 &&
    normalizedDay <= daysInMonth(normalizedMonth)
  );
}

function getStorage(storage) {
  if (storage) return storage;
  return typeof localStorage === "undefined" ? null : localStorage;
}

export function loadPlayerBirthday(storage) {
  const target = getStorage(storage);
  if (!target) return null;
  try {
    const saved = JSON.parse(target.getItem(birthdayStorageKey) || "null");
    if (
      saved?.version !== 1 ||
      !isValidBirthday(saved.month, saved.day)
    ) {
      return null;
    }
    return { month: Number(saved.month), day: Number(saved.day) };
  } catch {
    return null;
  }
}

export function savePlayerBirthday(birthday, storage) {
  const target = getStorage(storage);
  if (!target || !isValidBirthday(birthday?.month, birthday?.day)) {
    return null;
  }
  const normalized = {
    month: Number(birthday.month),
    day: Number(birthday.day),
  };
  target.setItem(
    birthdayStorageKey,
    JSON.stringify({ version: 1, ...normalized }),
  );
  return normalized;
}

export function clearPlayerBirthday(storage) {
  const target = getStorage(storage);
  if (target) {
    target.removeItem(birthdayStorageKey);
  }
}

export function parsePlayerBirthday(data) {
  if (
    data?.version !== 1 ||
    !isValidBirthday(data.month, data.day)
  ) {
    throw new Error("无法识别玩家生日存档");
  }
  return {
    version: 1,
    month: Number(data.month),
    day: Number(data.day),
  };
}

export function birthdaysInMonth(villagers, month) {
  const selectedMonth = Number(month);
  return villagers
    .filter((row) => row.birthdayMonth === selectedMonth)
    .sort(
      (left, right) =>
        left.birthdayDay - right.birthdayDay ||
        left.name.localeCompare(right.name, "zh-CN"),
    );
}

export function nextBirthday(birthday, now = new Date()) {
  if (!isValidBirthday(birthday?.month, birthday?.day)) return null;

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let birthdayYear = today.getFullYear();
  const dateForYear = (year) =>
    new Date(
      year,
      birthday.month - 1,
      Math.min(birthday.day, daysInMonth(birthday.month, year)),
    );
  let date = dateForYear(birthdayYear);
  if (date < today) {
    birthdayYear += 1;
    date = dateForYear(birthdayYear);
  }
  return {
    date,
    daysRemaining: Math.round((date - today) / 86_400_000),
  };
}
