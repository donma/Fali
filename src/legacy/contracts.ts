export interface ResponseDataInfo {
  Id: string;
  Data: string;
  Ext1: string | null;
  Ext2: string | null;
  Ext3: string | null;
  Group: string;
}

export interface ResponseDataExist {
  IsInCache: boolean;
  IsInStorage: boolean;
}

export type Content = string | boolean | ResponseDataInfo | ResponseDataExist | null;

export interface Envelope {
  Content: Content;
  Sign: string | null;
  Status: string | null;
  Code: string | null;
  Message: string | null;
  TimeStamp: string | null;
}

export interface RequestFields {
  Id?: string | null;
  Data?: string | null;
  Ext1?: string | null;
  Ext2?: string | null;
  Ext3?: string | null;
  Group?: string | null;
  Table?: string | null;
  Sign?: string | null;
}

export const STRING_FIELDS = ['Id', 'Data', 'Ext1', 'Ext2', 'Ext3', 'Group', 'Table', 'Sign'] as const;

export const HELLO_OP = 'HELLO, I am Tatakosan Opetator,0';
export const HELLO_OP_CLEARED = 'HELLO, I am Tatakosan Opetator Clear Pool Already,0';
export const HELLO_QU = 'HELLO, I am Tatakosan Query,0';
export const TOKEN_ERROR = 'Token is Error';
