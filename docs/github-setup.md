# Cấu hình trên GitHub sau khi có commit đầu tiên

Các mục này là checklist thao tác trên GitHub, KHÔNG được tự bật chỉ vì repository có tài liệu/CODEOWNERS.

1. Settings → Collaborators: thêm 2 thành viên bằng username thật, quyền phù hợp.
2. Cả nhóm chốt TV1/TV2/TV3 tương ứng ai; điền docs/team.md và CODEOWNERS.
3. Rules/Rulesets hoặc Branch protection cho main nếu gói/quyền repository hỗ trợ: yêu cầu PR, 1 approval, conversation resolved, checks frontend-build và backend-check; không force push/xóa main.
4. Cho workflow CI chạy thành công ít nhất một lần để chọn đúng tên status check; không khóa vào check chưa tồn tại.
5. Chọn squash merge, có thể bật tự xóa branch sau merge.
6. CODEOWNERS chỉ định người review sau khi thay placeholder bằng tài khoản thật có quyền write. Yêu cầu code-owner review chỉ có hiệu lực khi ruleset hỗ trợ và được bật.

Nếu chưa bật được protection, nhóm vẫn tuân thủ quy ước bằng PR/review. Không mô tả repository là đã khóa main khi chưa xác minh.
