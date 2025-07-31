import { Amplify } from 'aws-amplify';

const awsConfig = {
  Auth: {
    Cognito: {
      userPoolId: 'ap-south-1_Tc6g6RyT7',
      userPoolClientId: '1p6pgm5gtpfc071orsrd1obues',
      userPoolClientSecret: '1bfd1pk5am3enlmkjber7tlan2pp5iambvove47a4dncs2efovsu',
      region: 'ap-south-1'
    }
  }
};

Amplify.configure(awsConfig);

export default awsConfig; 