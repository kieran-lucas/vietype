import type { Difficulty, Topic } from '../types/typing';

export interface PassageEntry {
  id: string;
  title: string;
  topic: Topic;
  difficulty: Difficulty;
  text: string;
}

/**
 * 24 original Vietnamese passages across all 8 topics and 3 difficulty levels.
 */
export const VIETNAMESE_PASSAGES: PassageEntry[] = [
  // Đời sống
  {
    id: 'doi-song-1',
    title: 'Nhịp sống buổi sáng',
    topic: 'doi-song',
    difficulty: 'de',
    text: 'Mỗi buổi sáng thức dậy sớm mang lại cảm giác rất dễ chịu. Khi phố xá còn yên tĩnh, tôi mở cửa sổ đón gió mát, pha một ấm trà nóng và sắp xếp công việc trong ngày. Chỉ cần nửa giờ chuẩn bị chu đáo, cả ngày làm việc phía trước sẽ trôi qua nhẹ nhàng và chủ động hơn rất nhiều.',
  },
  {
    id: 'doi-song-2',
    title: 'Thói quen đọc sách',
    topic: 'doi-song',
    difficulty: 'vua',
    text: 'Dành hai mươi phút đọc sách trước khi đi ngủ là một thói quen giản dị nhưng mang lại giá trị lâu dài. Không chỉ giúp tâm trí tách khỏi ánh sáng màn hình, việc đọc chậm rãi từng trang giấy còn rèn luyện sự kiên nhẫn, làm giàu vốn từ tiếng Việt và mở ra nhiều góc nhìn sâu sắc về cuộc sống.',
  },
  {
    id: 'doi-song-3',
    title: 'Tối giản không gian làm việc',
    topic: 'doi-song',
    difficulty: 'kho',
    text: 'Một bàn làm việc tối giản không có nghĩa là trống trải, mà là chỉ giữ lại những vật dụng thực sự phục vụ cho sự tập trung. Khi ánh sáng tự nhiên, tư thế ngồi chuẩn xác và sự gọn gàng được kết hợp hài hòa, hiệu suất tư duy tăng lên rõ rệt, đồng thời giảm thiểu cảm giác quá tải thị giác vào cuối ngày.',
  },

  // Công nghệ
  {
    id: 'cong-nghe-1',
    title: 'Kỹ năng gõ phím chuẩn',
    topic: 'cong-nghe',
    difficulty: 'de',
    text: 'Gõ phím bằng mười ngón là kỹ năng hữu ích cho mọi người làm việc với máy tính. Khi ngón tay quen vị trí các phím, bạn không cần nhìn xuống bàn phím mà vẫn viết được văn bản nhanh và ít lỗi. Tốc độ sẽ tăng tự nhiên nếu bạn ưu tiên độ chính xác trước.',
  },
  {
    id: 'cong-nghe-2',
    title: 'Tiếng Việt trong kỷ nguyên số',
    topic: 'cong-nghe',
    difficulty: 'vua',
    text: 'Hệ thống dấu thanh và dấu phụ của tiếng Việt tạo nên thách thức thú vị cho thiết kế phần mềm. Nhờ chuẩn Unicode và các bộ gõ phổ biến như Telex hay VNI, người dùng có thể soạn thảo văn bản mượt mà trên mọi thiết bị. Một ứng dụng tốt phải tôn trọng bộ gõ của hệ điều hành thay vì can thiệp thô bạo vào phím bấm.',
  },
  {
    id: 'cong-nghe-3',
    title: 'Nghệ thuật thiết kế giao diện chính xác',
    topic: 'cong-nghe',
    difficulty: 'kho',
    text: 'Trong thiết kế sản phẩm số, sự tinh tế thường nằm ở những chi tiết ít ai để ý: khoảng cách dòng đủ thoáng cho dấu tiếng Việt, bảng số thẳng hàng không rung lắc khi thông số thay đổi, và độ trễ phản hồi gần như bằng không. Khi mọi thành phần thừa thãi được lược bỏ, công cụ trở nên trong suốt để người dùng tập trung hoàn toàn vào công việc.',
  },

  // Khoa học
  {
    id: 'khoa-hoc-1',
    title: 'Chu trình của nước',
    topic: 'khoa-hoc',
    difficulty: 'de',
    text: 'Nước trên Trái Đất luôn vận động theo một vòng tuần hoàn liên tục. Dưới sức nóng của mặt trời, nước từ sông, hồ và đại dương bốc hơi lên cao, ngưng tụ thành mây rồi rơi xuống mặt đất thành mưa. Nhờ chu trình tự nhiên này, sự sống trên hành tinh được duy trì suốt hàng tỷ năm.',
  },
  {
    id: 'khoa-hoc-2',
    title: 'Phương pháp nghiên cứu khoa học',
    topic: 'khoa-hoc',
    difficulty: 'vua',
    text: 'Mọi bước tiến lớn trong khoa học đều bắt đầu từ khả năng quan sát tỉ mỉ và đặt câu hỏi đúng trọng tâm. Từ giả thuyết ban đầu, các nhà nghiên cứu thiết kế thí nghiệm có đối chứng, thu thập số liệu khách quan và kiểm tra lại kết quả nhiều lần. Chính tính minh bạch và khả năng tái lập tạo nên độ tin cậy cho tri thức khoa học.',
  },
  {
    id: 'khoa-hoc-3',
    title: 'Năng lượng tái tạo và lưu trữ điện',
    topic: 'khoa-hoc',
    difficulty: 'kho',
    text: 'Chuyển dịch sang năng lượng tái tạo đặt ra bài toán kỹ thuật quan trọng về cân bằng lưới điện, bởi điện mặt trời và điện gió phụ thuộc vào điều kiện thời tiết. Các công nghệ lưu trữ hiện đại như pin trạng thái rắn, thủy điện tích năng và lưới điện thông minh đang giúp tối ưu hóa phân phối điện năng theo thời gian thực.',
  },

  // Thiên nhiên
  {
    id: 'thien-nhien-1',
    title: 'Mùa thu miền Bắc',
    topic: 'thien-nhien',
    difficulty: 'de',
    text: 'Mùa thu về mang theo nắng vàng dịu nhẹ và những cơn gió heo may mát rượi. Trên các con phố rợp bóng cây, lá bắt đầu chuyển màu và hương hoa sữa thoang thoảng trong không khí buổi tối. Đây là khoảng thời gian nhiều người yêu thích nhất trong năm vì thời tiết dễ chịu.',
  },
  {
    id: 'thien-nhien-2',
    title: 'Rừng ngập mặn ven biển',
    topic: 'thien-nhien',
    difficulty: 'vua',
    text: 'Rừng ngập mặn là hệ sinh thái đặc biệt nằm ở vùng giao thoa giữa đất liền và biển cả. Bộ rễ chằng chịt của cây đước, cây mắm giúp giữ phù sa, chống xói lở bờ biển và làm dịu sức mạnh của sóng lớn khi bão đổ bộ. Ngoài ra, đây còn là nơi trú ẩn và sinh sản của hàng trăm loài thủy sản quý giá.',
  },
  {
    id: 'thien-nhien-3',
    title: 'Bảo tồn đa dạng sinh học',
    topic: 'thien-nhien',
    difficulty: 'kho',
    text: 'Mỗi loài sinh vật trong rừng nguyên sinh đều giữ một mắt xích không thể thay thế trong mạng lưới cân bằng tự nhiên. Khi diện tích rừng bị thu hẹp hoặc khí hậu biến đổi bất thường, sự suy giảm của một quần thể nhỏ cũng có thể kéo theo hệ quả dây chuyền. Bảo tồn đa dạng sinh học vì thế là điều kiện sống còn cho tương lai.',
  },

  // Văn hóa
  {
    id: 'van-hoa-1',
    title: 'Hương vị ẩm thực ba miền',
    topic: 'van-hoa',
    difficulty: 'de',
    text: 'Ẩm thực Việt Nam rất phong phú và mang đậm dấu ấn của từng vùng miền. Miền Bắc chuộng vị thanh nhẹ và tinh tế, miền Trung nổi bật với hương vị đậm đà, còn miền Nam lại hào phóng vị ngọt dịu và nhiều loại rau tươi. Dù ở đâu, bữa ăn vẫn luôn gắn liền với sự sẻ chia.',
  },
  {
    id: 'van-hoa-2',
    title: 'Vẻ đẹp của tiếng Việt',
    topic: 'van-hoa',
    difficulty: 'vua',
    text: 'Tiếng Việt sở hữu hệ thống sáu thanh điệu uyển chuyển, khiến mỗi câu nói đều có nhạc tính tự nhiên. Chỉ cần thay đổi một dấu thanh, ý nghĩa và sắc thái biểu cảm của từ đã hoàn toàn khác biệt. Chính sự giàu có trong ngữ âm và từ vựng đã nuôi dưỡng kho tàng ca dao, tục ngữ và văn chương đặc sắc của người Việt Nam.',
  },
  {
    id: 'van-hoa-3',
    title: 'Làng nghề thủ công truyền thống',
    topic: 'van-hoa',
    difficulty: 'kho',
    text: 'Trải qua nhiều thế kỷ, các làng nghề gốm sứ, dệt lụa và chạm khắc gỗ vẫn bền bỉ giữ gìn tinh hoa lao động của cha ông. Trong bối cảnh hiện đại hóa nhanh chóng, nhiều nghệ nhân trẻ đã kết hợp kỹ thuật cổ truyền với tư duy thiết kế đương đại, đưa sản phẩm thủ công Việt Nam vươn ra thị trường quốc tế.',
  },

  // Du lịch
  {
    id: 'du-lich-1',
    title: 'Chiều bên phố cổ',
    topic: 'du-lich',
    difficulty: 'de',
    text: 'Khi hoàng hôn buông xuống, những mái ngói cổ ở Hội An nhuộm màu vàng ấm áp. Du khách thong thả dạo bước qua các con hẻm nhỏ, ngắm tường vàng rêu phong và thưởng thức một ly nước thảo mộc mát lành. Nhịp sống chậm rãi ở đây khiến ai ghé thăm cũng muốn ở lại lâu hơn.',
  },
  {
    id: 'du-lich-2',
    title: 'Cung đường cao nguyên',
    topic: 'du-lich',
    difficulty: 'vua',
    text: 'Hành trình xuyên qua các cung đường đèo Tây Nguyên mang lại cảm giác tự do khó tả. Hai bên đường là những đồi cà phê bạt ngàn xen lẫn rừng thông xanh thẳm, thấp thoáng trong làn sương sớm. Mỗi điểm dừng chân lại mở ra câu chuyện thú vị về văn hóa cồng chiêng và lòng hiếu khách của người dân bản địa.',
  },
  {
    id: 'du-lich-3',
    title: 'Du lịch bền vững tại các quần thể di sản',
    topic: 'du-lich',
    difficulty: 'kho',
    text: 'Phát triển du lịch tại các quần thể danh thắng đòi hỏi sự cân bằng khéo léo giữa khai thác kinh tế và bảo vệ cảnh quan nguyên bản. Việc kiểm soát lưu lượng khách, hạn chế rác thải nhựa và đào tạo hướng dẫn viên bản địa giúp mỗi chuyến đi vừa mang lại trải nghiệm sâu sắc, vừa góp phần gìn giữ di sản cho các thế hệ sau.',
  },

  // Giáo dục
  {
    id: 'giao-duc-1',
    title: 'Giá trị của việc tự học',
    topic: 'giao-duc',
    difficulty: 'de',
    text: 'Kiến thức trên lớp là nền tảng ban đầu, còn thói quen tự học giúp chúng ta tiến xa hơn mỗi ngày. Khi chủ động tìm hiểu điều mình tò mò, ghi chép ngắn gọn và thực hành thường xuyên, việc tiếp thu trở nên nhẹ nhàng và nhớ lâu hơn rất nhiều.',
  },
  {
    id: 'giao-duc-2',
    title: 'Môi trường trường đại học',
    topic: 'giao-duc',
    difficulty: 'vua',
    text: 'Những năm tháng tại trường đại học không chỉ cung cấp kiến thức chuyên ngành mà còn là cơ hội rèn luyện tư duy độc lập. Sinh viên học cách tra cứu tài liệu tin cậy, tranh luận có căn cứ và phối hợp cùng bạn bè trong các dự án thực tế. Những kỹ năng nền tảng này sẽ đồng hành lâu dài trong sự nghiệp.',
  },
  {
    id: 'giao-duc-3',
    title: 'Tư duy phản biện trong thời đại thông tin',
    topic: 'giao-duc',
    difficulty: 'kho',
    text: 'Khi thông tin xuất hiện dày đặc trên mọi nền tảng, khả năng chọn lọc và kiểm chứng nguồn tin trở thành năng lực thiết yếu. Tư duy phản biện không phải là hoài nghi cực đoan, mà là thói quen phân tích lập luận dựa trên bằng chứng xác thực, nhận diện thiên kiến và sẵn sàng điều chỉnh quan điểm khi có dữ liệu mới.',
  },

  // Xã hội
  {
    id: 'xa-hoi-1',
    title: 'Văn hóa giao tiếp hàng ngày',
    topic: 'xa-hoi',
    difficulty: 'de',
    text: 'Một lời cảm ơn chân thành hay thái độ lắng nghe lịch sự có thể làm cho không khí làm việc trở nên tích cực hơn rất nhiều. Trong xã hội hiện đại bận rộn, sự tử tế trong từng hành động nhỏ vẫn luôn là sợi dây gắn kết mọi người lại gần nhau.',
  },
  {
    id: 'xa-hoi-2',
    title: 'Không gian xanh trong đô thị',
    topic: 'xa-hoi',
    difficulty: 'vua',
    text: 'Các thành phố lớn ngày càng nhận ra vai trò thiết yếu của công viên, hàng cây ven đường và hồ điều hòa đối với chất lượng sống. Không gian xanh giúp hạ nhiệt vào mùa hè, cải thiện chất lượng không khí và tạo nơi giao lưu lành mạnh cho người dân thuộc mọi lứa tuổi.',
  },
  {
    id: 'xa-hoi-3',
    title: 'Chuyển đổi số và trách nhiệm cộng đồng',
    topic: 'xa-hoi',
    difficulty: 'kho',
    text: 'Công nghệ số giúp kết nối các vùng miền, mở rộng cơ hội tiếp cận giáo dục và dịch vụ công minh bạch hơn. Tuy nhiên, để quá trình chuyển đổi diễn ra công bằng, xã hội cần chú trọng phổ cập kỹ năng số cho người cao tuổi và cư dân vùng xa, đảm bảo không ai bị bỏ lại phía sau trên hành trình phát triển.',
  },
];
