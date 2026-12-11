// math.test.js
import test from "node:test";
import assert from "node:assert";

function add(a, b) {
  return a + b;
}

test("adds two numbers", () => {
  assert.strictEqual(add(2, 3), 5);
});

// Терминал дээрээ доорх хоёр командыг бичиж өөрийн одоогийн аккаунтын нэр болон имэйл хаягийг тохируулна уу:
// bash
// git config --global user.name "tsdashzeveg1212-max"
// git config --global user.email "таны_одоогийн_имэйл@gmail.com"
// Use code with caution.
// • Анхаарах зүйл: "таны_одоогийн_имэйл@gmail.com" гэдгийн оронд яг tsdashzeveg1212-max аккаунтаа бүртгүүлсэн имэйл хаягаа бичээрэй.
// • Энэ тохиргоог хийсний дараагаас таны хийх шинэ өөрчлөлтүүд бүгд өөрийн чинь зөв аккаунт дээр харагдах болно.
// • Мөн эхний зураг дээрх хавтаснуудын жагсаалтаас харахад таны test хавтас амжилттай орсон байна. Хажууд нь байгаа улаан X тэмдэг нь зөвхөн GitHub Actions буюу автомат шалгалт/байршуулалт (deployment) амжилтгүй болсныг илэрхийлж байгаа болохоос код ороогүй гэсэн үг биш юм.
