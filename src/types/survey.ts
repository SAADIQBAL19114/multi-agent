export interface DemographicData {
  residence: string;
  email: string;
  origin: string;
  gender: string;
  age: string;
  education: string;
  marital: string;
  children: string;
  employed: string;
  license: string;
}

export interface ScenarioAnswers {
  q1: string;
  q2: string;
  q3: string;
  q4: string;
  q5: string;
  q6: string;
  q7: string;
  q8: string;
  q9: string;
  q10: string;
  q11: string;
  q12: string;
}

export interface SurveyData extends DemographicData, ScenarioAnswers {
  _id?: string;
}

export interface ScenarioQuestion {
  id: string;
  label: string;
  image?: string;
  video?: string;
  videoDuration?: number;
  choices: string[];
}
