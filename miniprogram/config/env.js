const CLOUD_ENV_ID = 'cloud1-d9g489ndv288a4267';

module.exports = {
  CLOUD_ENV_ID,
  LIMITS: {
    singleInputCharLimit: 300,
    userDailyRequestLimit: 30,
    userDailyCharLimit: 5000,
    userMonthlyRequestLimit: 500,
    userMonthlyCharLimit: 80000,
    globalMonthlyWarningLimit: 1200000,
    globalMonthlyHardLimit: 1500000
  }
};
