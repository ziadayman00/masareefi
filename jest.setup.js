/* AsyncStorage مش بيشتغل جوه jest، فبنستخدم الموك الرسمي بتاعه. */
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
