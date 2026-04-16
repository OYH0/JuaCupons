-- Adiciona os roles 'admin' e 'master' ao enum user_role
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'admin';
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'master';
