import { Amplify } from 'aws-amplify';

const awsConfig = {
  Auth: {
    Cognito: {
      userPoolId: 'ap-south-2_vuK8Tts3H',
      userPoolClientId: '1q3p48upfm0ab105j45k36k6ee',
      region: 'ap-south-2'
    }
  }
};

Amplify.configure(awsConfig);

export default awsConfig; 