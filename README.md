# StudySprint

StudySprint - простий навчальний MVP для організації одного активного спринта і задач. На цьому етапі додано Firebase Authentication, профіль користувача та Firestore-документ профілю.

## Технології

- HTML5
- CSS3
- Чистий JavaScript
- Firebase Authentication
- Firebase Firestore
- `localStorage` для спринта і задач поточного користувача

## Запуск

Через ES modules і Firebase SDK відкривайте проєкт через локальний статичний сервер або Firebase Hosting.

Приклад локального запуску:

```bash
npx serve .
```

або будь-який інший простий статичний сервер з кореня проєкту.

## Налаштування Firebase

1. Створіть Firebase-проєкт.
2. Увімкніть Authentication з провайдером Email/Password.
3. Створіть Firestore Database.
4. Вставте конфігурацію вебдодатка у `firebase-config.js`.
5. Додайте правила з `firestore.rules` у Firestore Rules.

`firebase-config.js` навмисно містить плейсхолдери `ВСТАВИТЬ`, а не реальні ключі.

## Можливості

- реєстрація користувача;
- вхід і вихід;
- створення документа `users/{userId}` у Firestore;
- перегляд профілю;
- редагування імені користувача;
- створення та редагування одного активного навчального спринта;
- додавання, редагування, видалення задач;
- статуси задач: `Заплановано`, `У процесі`, `Виконано`;
- автоматичний розрахунок прогресу;
- візуальне виділення прострочених задач;
- окремі дані в `localStorage` для кожного користувача;
- очищення даних поточного користувача з підтвердженням;
- завантаження демонстраційних даних.

## Структура

```text
index.html
styles.css
script.js
firebase-config.js
firestore.rules
README.md
```

## Firestore Rules

```js
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, update, delete: if request.auth != null && request.auth.uid == userId;
      allow create: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

## Обмеження MVP

У цій версії немає групових спринтів, кількох спринтів, архіву, email-сповіщень або складної статистики. Спринти і задачі поки залишаються в `localStorage`, але ізольовані за `userId`.
