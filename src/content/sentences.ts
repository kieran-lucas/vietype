import type { Difficulty, Topic } from '../types/typing';

export interface SentenceEntry {
  text: string;
  difficulty: Difficulty;
  topic: Topic;
}

/**
 * 64 original, natural Vietnamese sentences covering all 8 topics and 3 difficulty levels.
 */
export const VIETNAMESE_SENTENCES: SentenceEntry[] = [
  // Đời sống
  { text: 'Buổi sáng trời mát mẻ, tôi pha một tách trà nóng và đọc tin tức.', difficulty: 'de', topic: 'doi-song' },
  { text: 'Đi bộ ba mươi phút mỗi ngày giúp tinh thần luôn tỉnh táo và thoải mái.', difficulty: 'de', topic: 'doi-song' },
  { text: 'Cả nhà quây quần bên mâm cơm tối sau một ngày làm việc bận rộn.', difficulty: 'de', topic: 'doi-song' },
  { text: 'Duy trì thói quen ngủ sớm giúp cơ thể phục hồi năng lượng hiệu quả hơn.', difficulty: 'vua', topic: 'doi-song' },
  { text: 'Ghi chép kế hoạch hằng ngày giúp chúng ta tập trung vào những việc quan trọng nhất.', difficulty: 'vua', topic: 'doi-song' },
  { text: 'Một không gian làm việc gọn gàng, đủ ánh sáng tự nhiên sẽ giảm cảm giác mệt mỏi.', difficulty: 'vua', topic: 'doi-song' },
  { text: 'Quản lý tài chính cá nhân đòi hỏi sự kỷ luật, kế hoạch dài hạn và thói quen chi tiêu hợp lý.', difficulty: 'kho', topic: 'doi-song' },
  { text: 'Cân bằng giữa công việc chuyên môn và thời gian nghỉ ngơi là nền tảng của năng suất bền vững.', difficulty: 'kho', topic: 'doi-song' },

  // Công nghệ
  { text: 'Bàn phím cơ mang lại cảm giác gõ rõ ràng và độ bền cao theo thời gian.', difficulty: 'de', topic: 'cong-nghe' },
  { text: 'Mạng internet tốc độ cao giúp việc trao đổi tài liệu trở nên nhanh chóng.', difficulty: 'de', topic: 'cong-nghe' },
  { text: 'Sao lưu dữ liệu định kỳ là cách đơn giản nhất để phòng tránh mất mát thông tin.', difficulty: 'de', topic: 'cong-nghe' },
  { text: 'Phần mềm hiện đại luôn chú trọng trải nghiệm người dùng và khả năng phản hồi tức thì.', difficulty: 'vua', topic: 'cong-nghe' },
  { text: 'Chuẩn mã hóa Unicode giúp tiếng Việt hiển thị chính xác trên mọi hệ điều hành.', difficulty: 'vua', topic: 'cong-nghe' },
  { text: 'Kiểm thử tự động giúp đội ngũ kỹ sư phát hiện lỗi sớm trước khi phát hành sản phẩm.', difficulty: 'vua', topic: 'cong-nghe' },
  { text: 'Kiến trúc phần mềm mô-đun giúp hệ thống dễ bảo trì, mở rộng và tối ưu hóa hiệu năng xử lý.', difficulty: 'kho', topic: 'cong-nghe' },
  { text: 'Quá trình chuyển đổi số thúc đẩy nhiều doanh nghiệp ứng dụng trí tuệ nhân tạo vào phân tích dữ liệu.', difficulty: 'kho', topic: 'cong-nghe' },

  // Khoa học
  { text: 'Ánh sáng mặt trời mất khoảng tám phút để truyền tới Trái Đất.', difficulty: 'de', topic: 'khoa-hoc' },
  { text: 'Nước sôi ở một trăm độ C trong điều kiện áp suất tiêu chuẩn.', difficulty: 'de', topic: 'khoa-hoc' },
  { text: 'Thực vật xanh sử dụng ánh sáng để tổng hợp chất hữu cơ và giải phóng khí ôxy.', difficulty: 'de', topic: 'khoa-hoc' },
  { text: 'Các nhà nghiên cứu sử dụng kính thiên văn để quan sát những thiên hà xa xôi.', difficulty: 'vua', topic: 'khoa-hoc' },
  { text: 'Mỗi thí nghiệm khoa học đều cần quy trình đo đạc chính xác và khả năng tái lập.', difficulty: 'vua', topic: 'khoa-hoc' },
  { text: 'Năng lượng mặt trời và năng lượng gió đang dần thay thế nhiên liệu hóa thạch.', difficulty: 'vua', topic: 'khoa-hoc' },
  { text: 'Cơ học lượng tử mô tả hành vi của các hạt hạ nguyên tử với những quy luật hoàn toàn khác biệt.', difficulty: 'kho', topic: 'khoa-hoc' },
  { text: 'Phân tích xác suất thống kê cho phép kiểm chứng giả thuyết khoa học dựa trên dữ liệu thực nghiệm.', difficulty: 'kho', topic: 'khoa-hoc' },

  // Thiên nhiên
  { text: 'Rừng thông trên cao nguyên tỏa hương thơm dịu nhẹ trong làn sương sớm.', difficulty: 'de', topic: 'thien-nhien' },
  { text: 'Sau cơn mưa rào mùa hạ, bầu trời trở nên trong xanh và mát mẻ hẳn.', difficulty: 'de', topic: 'thien-nhien' },
  { text: 'Dòng sông uốn lượn qua những cánh đồng lúa chín vàng óng ả.', difficulty: 'de', topic: 'thien-nhien' },
  { text: 'Hệ sinh thái rừng ngập mặn đóng vai trò như bức tường chắn sóng tự nhiên ven biển.', difficulty: 'vua', topic: 'thien-nhien' },
  { text: 'Mùa thu ở miền Bắc thường có nắng nhẹ, gió heo may và bầu trời cao rộng.', difficulty: 'vua', topic: 'thien-nhien' },
  { text: 'Bảo vệ nguồn nước sạch là trách nhiệm chung của toàn thể cộng đồng.', difficulty: 'vua', topic: 'thien-nhien' },
  { text: 'Biến đổi khí hậu làm gia tăng tần suất các hiện tượng thời tiết cực đoan trên quy mô toàn cầu.', difficulty: 'kho', topic: 'thien-nhien' },
  { text: 'Bảo tồn đa dạng sinh học đòi hỏi sự phối hợp chặt chẽ giữa nghiên cứu thực địa và quản lý rừng bền vững.', difficulty: 'kho', topic: 'thien-nhien' },

  // Văn hóa
  { text: 'Áo dài là trang phục truyền thống tôn lên vẻ đẹp thanh lịch của người Việt.', difficulty: 'de', topic: 'van-hoa' },
  { text: 'Tiếng Việt giàu thanh điệu nên rất phù hợp với thơ ca và âm nhạc.', difficulty: 'de', topic: 'van-hoa' },
  { text: 'Ngày Tết là dịp để mọi người sum họp, thăm hỏi họ hàng và chúc nhau bình an.', difficulty: 'de', topic: 'van-hoa' },
  { text: 'Ẩm thực Việt Nam nổi bật nhờ sự hài hòa giữa các vị chua, cay, mặn, ngọt.', difficulty: 'vua', topic: 'van-hoa' },
  { text: 'Các làng nghề gốm sứ truyền thống vẫn lưu giữ nhiều kỹ thuật thủ công tinh xảo.', difficulty: 'vua', topic: 'van-hoa' },
  { text: 'Chữ Quốc ngữ góp phần quan trọng vào việc phổ biến tri thức và văn học hiện đại.', difficulty: 'vua', topic: 'van-hoa' },
  { text: 'Nghệ thuật thư pháp và kiến trúc cung đình phản ánh chiều sâu thẩm mỹ qua nhiều triều đại lịch sử.', difficulty: 'kho', topic: 'van-hoa' },
  { text: 'Việc bảo tồn di sản văn hóa phi vật thể giúp thế hệ trẻ hiểu rõ hơn về bản sắc dân tộc.', difficulty: 'kho', topic: 'van-hoa' },

  // Du lịch
  { text: 'Phố cổ Hội An rực rỡ ánh đèn lồng vào mỗi buổi tối bên dòng sông Hoài.', difficulty: 'de', topic: 'du-lich' },
  { text: 'Đà Lạt thu hút du khách nhờ khí hậu ôn hòa và những đồi thông xanh ngát.', difficulty: 'de', topic: 'du-lich' },
  { text: 'Vịnh Hạ Long nổi tiếng với hàng nghìn hòn đảo đá vôi kỳ vĩ trên mặt nước xanh.', difficulty: 'de', topic: 'du-lich' },
  { text: 'Cung đường ven biển miền Trung mở ra khung cảnh khoáng đạt giữa núi non và đại dương.', difficulty: 'vua', topic: 'du-lich' },
  { text: 'Chợ nổi miền Tây mang đến trải nghiệm độc đáo về nhịp sống gắn liền với sông nước.', difficulty: 'vua', topic: 'du-lich' },
  { text: 'Mùa lúa chín trên những thửa ruộng bậc thang Tây Bắc đẹp như một bức tranh sống động.', difficulty: 'vua', topic: 'du-lich' },
  { text: 'Du lịch sinh thái gắn với trải nghiệm bản địa đang trở thành xu hướng phát triển bền vững tại nhiều địa phương.', difficulty: 'kho', topic: 'du-lich' },
  { text: 'Quần thể danh thắng Tràng An kết hợp hài hòa giữa giá trị địa chất, cảnh quan hang động và di tích lịch sử.', difficulty: 'kho', topic: 'du-lich' },

  // Giáo dục
  { text: 'Đọc sách mỗi ngày giúp mở rộng vốn từ và rèn luyện khả năng tập trung.', difficulty: 'de', topic: 'giao-duc' },
  { text: 'Thư viện trường học là nơi yên tĩnh để học sinh tìm tài liệu và tự học.', difficulty: 'de', topic: 'giao-duc' },
  { text: 'Luyện gõ mười ngón đều đặn sẽ cải thiện đáng kể tốc độ soạn thảo văn bản.', difficulty: 'de', topic: 'giao-duc' },
  { text: 'Sinh viên trường đại học cần rèn luyện kỹ năng nghiên cứu độc lập và làm việc nhóm.', difficulty: 'vua', topic: 'giao-duc' },
  { text: 'Phương pháp học chủ động khuyến khích người học đặt câu hỏi và tự tìm lời giải.', difficulty: 'vua', topic: 'giao-duc' },
  { text: 'Ghi chú có hệ thống giúp hệ thống hóa kiến thức nhanh chóng trước mỗi kỳ thi.', difficulty: 'vua', topic: 'giao-duc' },
  { text: 'Tư duy phản biện và năng lực tự học suốt đời là hành trang thiết yếu trong kỷ nguyên tri thức.', difficulty: 'kho', topic: 'giao-duc' },
  { text: 'Chương trình đào tạo liên ngành giúp người học kết nối lý thuyết học thuật với bài toán thực tiễn.', difficulty: 'kho', topic: 'giao-duc' },

  // Xã hội
  { text: 'Giao thông công cộng thuận tiện giúp giảm ùn tắc và tiết kiệm thời gian đi lại.', difficulty: 'de', topic: 'xa-hoi' },
  { text: 'Sự tôn trọng và lắng nghe là nền tảng cho mọi cuộc trò chuyện hiệu quả.', difficulty: 'de', topic: 'xa-hoi' },
  { text: 'Nhiều bạn trẻ tích cực tham gia các hoạt động thiện nguyện vì cộng đồng.', difficulty: 'de', topic: 'xa-hoi' },
  { text: 'Quy hoạch đô thị xanh tạo thêm công viên và không gian sinh hoạt cho người dân.', difficulty: 'vua', topic: 'xa-hoi' },
  { text: 'Hợp tác quốc tế mở ra nhiều cơ hội trao đổi tri thức, thương mại và công nghệ.', difficulty: 'vua', topic: 'xa-hoi' },
  { text: 'Minh bạch thông tin giúp nâng cao niềm tin trong các tổ chức và doanh nghiệp.', difficulty: 'vua', topic: 'xa-hoi' },
  { text: 'Mô hình kinh tế tuần hoàn hướng tới tối ưu hóa tài nguyên, giảm thiểu rác thải và bảo vệ môi trường.', difficulty: 'kho', topic: 'xa-hoi' },
  { text: 'Người Việt Nam đang chủ động hội nhập quốc tế bằng tinh thần đổi mới sáng tạo và trách nhiệm cộng đồng.', difficulty: 'kho', topic: 'xa-hoi' },
];
