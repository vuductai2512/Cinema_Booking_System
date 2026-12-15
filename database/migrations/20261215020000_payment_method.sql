USE cinema_local;
ALTER TABLE payments
  ADD COLUMN payment_method ENUM('MOMO','VNPAY','CARD') NULL;
